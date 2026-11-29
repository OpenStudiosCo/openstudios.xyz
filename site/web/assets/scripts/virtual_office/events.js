/**
 * Events
 * 
 * Handles user interaction with the scene.
 */
import * as THREE from 'three';

import { calculateAdjustedGapSize, createOfficeRoom, setCameraFOV, doorWidth, doorDepth, doorHeight } from '../virtual_office.js';

import { updateDeskZ } from './furniture.js';
import { resetReusables } from './tweens.js';

import { getMeshWidth } from './helpers.js';

import { setupBlogWallTitle, clearBlogWallTitle, updateBlogLayout } from './furniture/corkboard.js';
import { updatePortraitLayout } from './furniture/pets.js';

export async function handleViewportChange() {
  window.virtual_office.settings.adjusted_gap = calculateAdjustedGapSize();
  window.virtual_office.room_depth = 8 * window.virtual_office.settings.adjusted_gap;

  var width = window.innerWidth;
  var height = window.innerHeight;

  window.virtual_office.renderers.webgl.setSize( width, height );

  if ( window.virtual_office.effects && window.virtual_office.effects.passes.length > 0 )
    window.virtual_office.effects.setSize( width, height );

  window.virtual_office.camera.aspect = width / height;

  window.virtual_office.camera.fov = setCameraFOV( window.virtual_office.camera.aspect );
  if ( !window.virtual_office.selected && !window.virtual_office.moving ) {
    let posZ = -20;
    window.virtual_office.camera.position.z = posZ + ( window.virtual_office.room_depth / 2 );
    window.virtual_office.camera.rotation.x = - ( Math.PI / 30 ) * window.virtual_office.camera.aspect;
  }
  window.virtual_office.camera.updateProjectionMatrix();

  const newRoom = await createOfficeRoom();
  window.virtual_office.scene_objects.room.geometry = newRoom.geometry;

  if ( !window.virtual_office.started ) {
    if ( window.virtual_office.camera.aspect < 0.88 ) {
      window.virtual_office.settings.startPosZ = -5;
    }
    else {
      window.virtual_office.settings.startPosZ = -10;
    }
  }
  else {

    // Adjust desk positions based on the aspect ratio
    window.virtual_office.scene_objects.deskGroup.children.forEach( function ( mesh, i ) {
      if ( mesh.name == 'desk' ) {
        updateDeskZ( mesh, mesh.deskIndex );

        updateDeskZ( mesh.webGLScreen, mesh.deskIndex );

        mesh.webGLScreen.position.z += .175;

      }

      if ( mesh.name == 'chair' ) {
        updateDeskZ( mesh, mesh.deskIndex );
      }
    } );

    let backWallZ = - 15 - window.virtual_office.room_depth / 2;
    window.virtual_office.scene_objects.wallGroup.position.z = backWallZ;
    window.virtual_office.scene_objects.tvWebGL.position.z = backWallZ + 1;

    window.virtual_office.scene_objects.door.position.z = - 15 + ( window.virtual_office.room_depth / 2 );
    window.virtual_office.scene_objects.door_frame.position.z = - 15 + ( window.virtual_office.room_depth / 2 );

    updateBlogLayout( window.virtual_office.scene_objects.blogWall );

    window.virtual_office.scene_objects.blogWall.position.z = - 15 - ( ( window.virtual_office.room_depth / 8 ) * 1.5 );

    // Update camera position if viewing corkboard.
    if ( window.virtual_office.selected.name == 'corkBoard' ) {
      let [ targetPosition, targetRotation ] = window.virtual_office.scene_objects.blogWall.getViewingCoords();

      window.virtual_office.camera.position.copy( targetPosition );
      window.virtual_office.camera.rotation.copy( targetRotation );

    }

    if ( window.virtual_office.scene_objects.blog_selected_title ) {
      let meshWidth = getMeshWidth( window.virtual_office.scene_objects.blog_selected_title ) * .1;
      window.virtual_office.scene_objects.blog_selected_title.position.set( - meshWidth / 2, window.virtual_office.camera.aspect >= 0.88 ? 0 : 6.5, .1 );
    }

    if ( window.virtual_office.scene_objects.blog_sign ) {
      window.virtual_office.scene_objects.blog_sign.position.set( -3, window.virtual_office.camera.aspect >= 0.88 ? 6.5 : 10, 0.1 );
    }

    if ( window.virtual_office.scene_objects.portraits ) {
      window.virtual_office.scene_objects.portraits.position.z = - 15 + ( ( window.virtual_office.room_depth / 8 ) * 2.5 );
      window.virtual_office.scene_objects.portraits.children.forEach( ( portraitChild, i ) => {
        if ( portraitChild.name == 'portrait' ) {
          updatePortraitLayout( portraitChild, i )
        }
      });
    }
    if ( window.virtual_office.selected.name == 'portraits' ) {
      let [ targetPosition, targetRotation ] = window.virtual_office.scene_objects.portraits.getViewingCoords();

      window.virtual_office.camera.position.copy( targetPosition );
      window.virtual_office.camera.rotation.copy( targetRotation );
    }

    if ( window.virtual_office.scene_objects.pet_sign ) {
      window.virtual_office.scene_objects.pet_sign.position.set( -6, window.virtual_office.camera.aspect >= 0.88 ? 3 : 15, 0.1 );
    }
  }
}

export function handleInteractions() {
  // update the picking ray with the camera and pointer position
  window.virtual_office.raycaster.setFromCamera( new THREE.Vector2( window.virtual_office.pointer.x, window.virtual_office.pointer.y ), window.virtual_office.camera );

  // calculate objects intersecting the picking ray
  const intersects = window.virtual_office.raycaster.intersectObjects( window.virtual_office.scene.children );

  if ( intersects.length > 0 ) {
    for ( let i = 0; i < intersects.length; i++ ) {

      // If nothing is selected, allow hover effects.
      if ( !window.virtual_office.selected ) {

        // Clear the hovered object.
        window.virtual_office.hovered = intersects[ i ].object;

        document.documentElement.style.cursor = "default";

        if ( intersects[ i ].object.name == "cat" ) {
          document.documentElement.style.cursor = "pointer";

          catHover( intersects[ i ].object.parent );

          break;
        }


        if ( intersects[ i ].object.name == "screen" || intersects[ i ].object.name == "desk_part" || intersects[ i ].object.name == "desk_label" ) {
          document.documentElement.style.cursor = "pointer";

          screenHover( intersects[ i ].object.parent );

          break;
        }

        if ( intersects[ i ].object.name == "blog_sign" || intersects[ i ].object.name == "corkBoard" || intersects[ i ].object.name == "corkboardMesh" ) {
          document.documentElement.style.cursor = "pointer";

          blogHover();

          break;
        }

        if ( intersects[ i ].object.name == "neon_sign" || intersects[ i ].object.name == "tv" ) {
          document.documentElement.style.cursor = "pointer";

          screenHover( intersects[ i ].object.parent );

          break;
        }

      }
      // Otherwise we're only tracking interaction with the exit sign.
      else {
        if ( window.virtual_office.selected.name == 'corkBoard' || window.virtual_office.selected.name == 'polaroid') {
          document.documentElement.style.cursor = "default";
         
          if ( intersects[ i ].object.name == "polaroid_image" ) {

            if ( window.virtual_office.hovered.uuid != intersects[ i ].object.parent.uuid ) {
              // Remove previous title.
              clearBlogWallTitle();
              // Setup current hovered polaroid title.
              setupBlogWallTitle( intersects[ i ].object.parent );
            }

            window.virtual_office.hovered = intersects[ i ].object.parent;

            document.documentElement.style.cursor = "pointer";

            polaroidHover( intersects[ i ].object.parent );

            break;
          }
          if ( intersects[ i ].object.name == "polaroid" ) {
            if ( window.virtual_office.hovered.uuid != intersects[ i ].object.uuid ) {
              // Remove previous title.
              clearBlogWallTitle();
              // Setup current hovered polaroid title.
              setupBlogWallTitle( intersects[ i ].object );
            }

            window.virtual_office.hovered = intersects[ i ].object;

            document.documentElement.style.cursor = "pointer";

            polaroidHover( intersects[ i ].object );

            break;
          }
          else {
            window.virtual_office.hovered = false;
          }
        }
        else {
          document.documentElement.style.cursor = "inherit";
          if ( !window.virtual_office.hovered ) {
            window.virtual_office.hovered = window.virtual_office.selected;
          }
        }
      }
    }
  }
  else {
    window.virtual_office.hovered = false;
  }
}

function catHover() {
  if ( window.virtual_office.state.pointerDown ) {
    activatePortraits();
  }
}

export function activatePortraits() {
  if ( window.virtual_office.moving || window.virtual_office.selected ) {
    return false;
  }

  window.virtual_office.moving = true;
  window.virtual_office.selected = window.virtual_office.scene_objects.portraits;
  const cat = window.virtual_office.scene_objects.cat && window.virtual_office.scene_objects.cat.getObjectByName( 'cat' );
  holdEffectHover( cat, 'return' );
  notifyOfficeView();

  let [ targetPosition, targetRotation ] = window.virtual_office.scene_objects.portraits.getViewingCoords();

  window.virtual_office.tweens.rotateCamera.to( { x: targetRotation.x, y: targetRotation.y, z: targetRotation.z }, 1000 ).start();
  window.virtual_office.tweens.moveCamera.to( targetPosition, 1000 ).onComplete( () => {
    document.getElementById( 'exitSign' ).style.display = 'block';
    window.virtual_office.state.pointerDown = false;
    focusExitIfKeyboard();
    notifyOfficeView();
  } ).start();

  return true;
}

function polaroidHover( polaroid ) {
  
  /**
   * Handle click.
   */
  if ( window.virtual_office.state.mouseDown && !window.virtual_office.moving ) {
    if ( window.virtual_office.selected.name == 'corkBoard') {
      activatePolaroid( polaroid );
    }
  }

  /**
   * Handle touch.
   */
  if ( window.virtual_office.state.touching && !window.virtual_office.moving ) {
    window.virtual_office.state.touching = false;
    if ( window.virtual_office.selected.name == 'polaroid' &&  window.virtual_office.selected.uuid == polaroid.uuid ) {

      // Start loading the screen.
      document.getElementById( 'pageOverlay' ).src = polaroid.userData.url;
      document.title = polaroid.userData.title;

      history.pushState( {}, "", polaroid.userData.url.replace( 'iframes/', '' ) );
      stretchSelectedScreen();
    }

    if ( window.virtual_office.selected.name == 'corkBoard' || window.virtual_office.selected.uuid != polaroid.uuid ) {

      window.virtual_office.selected = polaroid;
    
      clearBlogWallTitle();
      // Setup current hovered polaroid title.
      setupBlogWallTitle( polaroid );
    }
  }
  
}

function blogHover() {
  if ( window.virtual_office.state.pointerDown ) {
    activateBlog();
  }
}

export function activateBlog() {
  if ( window.virtual_office.moving || window.virtual_office.selected ) {
    return false;
  }

  window.virtual_office.moving = true;
  window.virtual_office.selected = window.virtual_office.scene_objects.blogWall;
  holdEffectHover( window.virtual_office.scene_objects.blogWall.getObjectByName( 'corkboardMesh' ), 'arrive' );
  notifyOfficeView();

  let [ targetPosition, targetRotation ] = window.virtual_office.scene_objects.blogWall.getViewingCoords();

  window.virtual_office.tweens.rotateCamera.to( { x: targetRotation.x, y: targetRotation.y, z: targetRotation.z }, 1000 ).start();
  window.virtual_office.tweens.moveCamera.to( targetPosition, 1000 ).onComplete( () => {
    clearEffectHover( 'arrive' );
    document.getElementById( 'exitSign' ).style.display = 'block';
    window.virtual_office.state.pointerDown = false;
    document.title = 'Blog | Open Studios | Perth, Western Australia';
    history.pushState( {}, "", '/blog.html' );
    focusExitIfKeyboard();
    notifyOfficeView();
  } ).start();

  return true;
}

function screenHover( screen ) {
  if ( window.virtual_office.state.pointerDown ) {
    activateScreen( screen );
  }
}

export function activateScreen( screen ) {
  if ( !screen || !screen.webGLScreen || window.virtual_office.moving || window.virtual_office.selected ) {
    return false;
  }

  window.virtual_office.moving = true;
  window.virtual_office.selected = screen;
  holdEffectHover( screen.getObjectByName( 'screen' ) || screen.getObjectByName( 'tv' ), 'return' );
  notifyOfficeView();

  let [ targetPosition, targetRotation ] = screen.webGLScreen.getViewingCoords();

  const overlay = document.getElementById( 'pageOverlay' );
  overlay.src = window.virtual_office.selected.webGLScreen.pageUrl;
  overlay.title = window.virtual_office.selected.webGLScreen.pageTitle;
  document.title = window.virtual_office.selected.webGLScreen.pageTitle + ' | Open Studios | Perth, Western Australia';

  history.pushState( {}, "", window.virtual_office.selected.webGLScreen.pageRealUrl );

  window.virtual_office.tweens.rotateCamera.to( { x: targetRotation.x, y: targetRotation.y, z: targetRotation.z }, 1000 ).start();
  window.virtual_office.tweens.moveCamera.to( targetPosition, 1000 ).onComplete( stretchSelectedScreen ).start();

  return true;
}

export function activatePolaroid( polaroid ) {
  if ( !polaroid || window.virtual_office.moving || !window.virtual_office.selected ) {
    return false;
  }

  const selectedName = window.virtual_office.selected.name;
  if ( selectedName != 'corkBoard' && selectedName != 'polaroid' ) {
    return false;
  }

  window.virtual_office.selected = polaroid;

  const title = String( polaroid.userData.title || 'Blog post' ).replace( /\s*\n\s*/g, ' ' );
  const overlay = document.getElementById( 'pageOverlay' );
  overlay.src = polaroid.userData.url;
  overlay.title = title;
  document.title = title;

  history.pushState( {}, "", polaroid.userData.url.replace( 'iframes/', '' ) );
  stretchSelectedScreen();
  clearBlogWallTitle();
  notifyOfficeView();

  return true;
}

export function handleExitSign() {

  if ( ! window.virtual_office.started && window.virtual_office.selected.name == 'polaroid' ) {
    window.virtual_office.started = true;
    document.title = 'Blog | Open Studios | Perth, Western Australia';
    history.pushState( {}, "", '/blog.html' );
  
    shrinkScreenBack();
    window.virtual_office.hovered = window.virtual_office.selected;
    window.virtual_office.selected = window.virtual_office.scene_objects.blogWall;
    clearBlogWallTitle();
    focusExitIfKeyboard();
    notifyOfficeView();
  }
  else {
    clearBlogWallTitle();
    window.virtual_office.started = true;
    document.title = 'Open Studios | Perth, Western Australia';
    history.pushState( {}, "", '/' );
  
    window.virtual_office.moving = true;
    var targetRotation = - ( Math.PI / 30 ) * window.virtual_office.camera.aspect;
  
    // Animate the camera resetting from any other position.
    resetReusables();
    window.virtual_office.tweens.resetCameraRotation.start();
    window.virtual_office.tweens.resetCameraPosition.onStart( shrinkScreenBack ).start();
    document.getElementById( 'exitSign' ).style.display = 'none';
    window.virtual_office.selected = false;
    notifyOfficeView();
    focusExitIfKeyboard();
  }

}

/**
 * Helpers
 */

function notifyOfficeView() {
  document.dispatchEvent( new CustomEvent( 'office-view-changed' ) );
}

function holdEffectHover( object, release ) {
  window.virtual_office.effectHover = object || null;
  window.virtual_office.effectHoverRelease = object ? release : null;
}

function clearEffectHover( release ) {
  if ( window.virtual_office.effectHoverRelease == release ) {
    window.virtual_office.effectHover = null;
    window.virtual_office.effectHoverRelease = null;
  }
}

function setFallbackHidden( hidden ) {
  const wrapper = document.getElementById( 'page-wrapper' );
  if ( !wrapper ) {
    return;
  }

  if ( hidden ) {
    if ( wrapper.contains( document.activeElement ) ) {
      const exitSign = document.getElementById( 'exitSign' );
      if ( exitSign && exitSign.style.display == 'block' ) {
        exitSign.focus();
      }
    }
    // aria-hidden drops it from the accessibility tree. inert also takes it out of tab order.
    wrapper.setAttribute( 'aria-hidden', 'true' );
    wrapper.inert = true;
  }
  else {
    wrapper.inert = false;
    wrapper.removeAttribute( 'aria-hidden' );
  }
}

function focusExitIfKeyboard() {
  if ( !window.virtual_office.keyboardActivation ) {
    return;
  }

  window.virtual_office.keyboardActivation = false;
  const exitSign = document.getElementById( 'exitSign' );
  if ( exitSign && exitSign.style.display == 'block' ) {
    exitSign.focus();
    return;
  }

  const toggle = document.getElementById( 'office-menu-toggle' );
  if ( toggle && !toggle.hidden ) {
    toggle.focus();
  }
}

// Function to update the CSS object's size to fit the visible space
function stretchSelectedScreen() {

  document.getElementById( 'pageOverlay' ).style.display = 'block';

  document.getElementById( 'exitSign' ).style.display = 'block';
  setFallbackHidden( true );
  focusExitIfKeyboard();
  notifyOfficeView();

  window.virtual_office.started = false;
  window.virtual_office.state.mouseDown = false;
  window.virtual_office.state.pointerDown = false;
}

// Restore the CSS object to its original size.
function shrinkScreenBack() {

  // Reset scroll position of the iFrame
  document.getElementById( 'pageOverlay' ).contentWindow.scrollTo( 0, 0 );

  document.getElementById( 'pageOverlay' ).style.display = 'none';
  setFallbackHidden( false );

  // Run this in case viewport was changed while we were in full screen mode.
  handleViewportChange();

}