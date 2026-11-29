import * as THREE from 'three';

import { setupOfficeAccess } from 'virtual_office/a11y.js';

export function startTweening() {
  setTimeout(() => {
    let loadingSign = document.getElementById('loadingSign');
    if (loadingSign) {
      loadingSign.style.display = 'none';
    }

    // Select intro sequence based on matrix entry type.
    if (window.matrix_scene.type == 'fullscreen') {
      window.virtual_office.started = true;
      flickerEffect();
    }

    if (window.matrix_scene.type == 'button') {
      let matched = false;
      // Check which page we came through so we can grab it's position.
      for ( var screen_id in window.virtual_office.screens) {
        const screen = window.virtual_office.screens[screen_id];
        if (window.location.pathname.indexOf( screen.slug ) >= 0 ) {
          matched = true;

          let [ targetPosition, targetRotation ] = screen.mesh.getViewingCoords( );

          window.virtual_office.camera.position.copy(targetPosition);
          window.virtual_office.camera.rotation.copy(targetRotation);
        }
      }

      // Fall back for all other pages entering via pokematrix.
      if ( ! matched ) {
        if ( window.location.href.indexOf('/blog') >= 0 ) {
          let [ targetPosition, targetRotation ] = window.virtual_office.scene_objects.blogWall.getViewingCoords( );
          window.virtual_office.camera.position.copy(targetPosition);
          window.virtual_office.camera.rotation.copy(targetRotation);
        }
      }

      updateFlickering( { emissiveIntensity: 1 } );
      setupOfficeAccess();
    }
    
  }, 250);
  
}

export function updateTweens(currentTime) {
  for (var tween in window.virtual_office.tweens) {
    window.virtual_office.tweens[tween].update(currentTime);
  }
  //TWEEN.update(currentTime);
}

export function setupTweens( ) {

  /**
   * Slide back
   * Animation: Automatic, single use
   */
   window.virtual_office.tweens.slideBack = slideBack( );

  /**
   * Open the door
   * Animation: Automatic, single use
   */
  let doorRotation = - Math.PI / 2;
  window.virtual_office.tweens.openDoor = openDoor( doorRotation );

  /**
   * Enter the office
   * Animation: Automatic, single use
   */
  window.virtual_office.tweens.enterTheOffice = enterTheOffice( );

  /**
   * Camera dolly up.
   * Animation: Automatic, single use
   */  
  window.virtual_office.tweens.dollyUp = dollyUp();

  /**
   * Camera pan down.
   * Animation: Automatic, single use
   */
  window.virtual_office.tweens.panDown = panDown( );

  resetReusables();

}

// Intro sequence.


// Create the flickering effect with emissive intensity
function flickerEffect() {
  const duration = 0.5; // Duration of the startup flickering (adjust as needed)
  const delay = 1; // Delay before the flickering starts (adjust as needed)

  // Use a sine wave function to generate flickering values
  const intensityValues = [];
  const numSteps = 30; // Number of steps in the flickering animation
  for (let i = 0; i < numSteps; i++) {
    const t = i / (numSteps - 1); // Normalize time from 0 to 1
    const intensity = Math.sin(t * Math.PI) ** 2; // Sine wave function for flickering effect
    const randomVariation = Math.random() * 0.2 + 0.9; // Random variation between 0.9 and 1.1

    intensityValues.push(intensity * randomVariation);
  }

  let dummy = { emissiveIntensity: 0 };

  // Chain the tweens to create the flickering effect
  window.virtual_office.tweens.doorSignFlickerA = new TWEEN.Tween( dummy )
    .easing(TWEEN.Easing.Quadratic.Out)
    .to({ emissiveIntensity: 0.8 }, duration * 1000) // Start at 0 intensity
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerB = new TWEEN.Tween( dummy )
    .delay( duration * 1000)
    .to({ emissiveIntensity: 0 }, 0.1 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerC = new TWEEN.Tween( dummy )
    .delay( (duration + 0.1 ) * 1000)
    .easing(TWEEN.Easing.Quadratic.Out)
    .to({ emissiveIntensity: 0.4 }, 0.2 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerD = new TWEEN.Tween( dummy )
    .delay( (duration + 0.1 + 0.2 ) * 1000)
    .to({ emissiveIntensity: 0 }, 0.1 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerE = new TWEEN.Tween( dummy )
    .easing(TWEEN.Easing.Quadratic.Out)
    .to({ emissiveIntensity: 0.4 }, 0.2 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerF = new TWEEN.Tween( dummy )
    .to({ emissiveIntensity: 0 }, 0.1 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) });
  window.virtual_office.tweens.doorSignFlickerG = new TWEEN.Tween( dummy )
    .easing(TWEEN.Easing.Quadratic.Out)
    .to({ emissiveIntensity: 1 }, 0.2 * 1000)
    .onUpdate((obj) => { updateFlickering(obj) })
    .onComplete(()=>{
      window.virtual_office.tweens.slideBack.start();
    });

  window.virtual_office.tweens.doorSignFlickerA.chain( window.virtual_office.tweens.doorSignFlickerB );
  window.virtual_office.tweens.doorSignFlickerB.chain( window.virtual_office.tweens.doorSignFlickerC );
  window.virtual_office.tweens.doorSignFlickerC.chain( window.virtual_office.tweens.doorSignFlickerD );
  window.virtual_office.tweens.doorSignFlickerD.chain( window.virtual_office.tweens.doorSignFlickerE );
  window.virtual_office.tweens.doorSignFlickerE.chain( window.virtual_office.tweens.doorSignFlickerF );
  window.virtual_office.tweens.doorSignFlickerF.chain( window.virtual_office.tweens.doorSignFlickerG );

  window.virtual_office.tweens.doorSignFlickerA.start();
}

function updateFlickering(obj) {
  window.virtual_office.scene_objects.door_sign.traverse((mesh) => {
    if (mesh.isMesh) {
      // console.log(mesh);
      // debugger;
      mesh.material.emissiveIntensity = obj.emissiveIntensity;
    }
  });
}

function enterTheOffice ( ) {
  let coords = { x: 15 + ( window.virtual_office.room_depth / 2 ) }; // Start at (0, 0)
  let targetZ = - 20 + (window.virtual_office.room_depth / 2);
  return new TWEEN.Tween(coords, false) // Create a new tween that modifies 'coords'.
  .to({ x: targetZ }, 1000) // Move to (300, 200) in 1 second.
  .easing(TWEEN.Easing.Quadratic.InOut) // Use an easing function to make the animation smooth.
  .onUpdate(() => {
    // Called after tween.js updates 'coords'.
    // Move 'box' to the position described by 'coords' with a CSS translation.
    window.virtual_office.camera.position.z = coords.x;
    window.virtual_office.camera.updateProjectionMatrix();
  })
  .onComplete(() => {
    window.virtual_office.scene_objects.room.material.forEach((material, i) => {
      if (material.opacity > 0 && material.name != 'floor' && material.name != 'ceiling') {
        window.virtual_office.scene_objects.room.material.side = THREE.BackSide;
      }
    });
    let loader_symbols = document.getElementById('loader_symbols');
    if (loader_symbols)
      loader_symbols.style.display = 'none';

    let pageWrapper = document.getElementById('page-wrapper');
    if (window.concealFallbackContent) {
      window.concealFallbackContent(pageWrapper);
    }
    setupOfficeAccess();
  });
}

function slideBack ( ) {
  let coords = { x: window.virtual_office.settings.startPosZ + ( window.virtual_office.room_depth / 2 ) }; // Start at (0, 0)
  let targetZ = 15 + (window.virtual_office.room_depth / 2);
  return new TWEEN.Tween(coords, false) // Create a new tween that modifies 'coords'.
  .to({ x: targetZ }, 1000) // Move to (300, 200) in 1 second.
  .easing(TWEEN.Easing.Quadratic.InOut) // Use an easing function to make the animation smooth.
  .onUpdate(() => {
    // Called after tween.js updates 'coords'.
    // Move 'box' to the position described by 'coords' with a CSS translation.
    window.virtual_office.camera.position.z = coords.x;
    window.virtual_office.camera.updateProjectionMatrix();
  })
  .onComplete(() => {
    window.virtual_office.tweens.openDoor.start();

    let loader_symbols = document.getElementById('loader_symbols');
    if (loader_symbols) {
      loader_symbols.style.transition = 'filter 5s';
      loader_symbols.style.filter = "blur(100px)";
    }
  })
}

function openDoor ( doorRotation ) {
  return new TWEEN.Tween(window.virtual_office.scene_objects.door.rotation)
  .to({ y: doorRotation }, 500) // Set the duration of the animation
  .onComplete(() => {
    window.virtual_office.tweens.enterTheOffice.start();
    window.virtual_office.tweens.panDown.delay(500).start();
    window.virtual_office.tweens.dollyUp.delay(500).start();
  })
  ;
}

function dollyUp ( ) {
  return new TWEEN.Tween(window.virtual_office.camera.position)
  .to({ y: 18 }, 500) // Set the duration of the animation
  .onUpdate(() => {
    window.virtual_office.camera.updateProjectionMatrix();
  });
}

function panDown ( ) {
  let cameraRotationX = - (Math.PI / 30) * window.virtual_office.camera.aspect;
  return new TWEEN.Tween(window.virtual_office.camera.rotation)
  .to({ x: cameraRotationX }, 500) // Set the duration of the animation
  .onUpdate(() => {
    window.virtual_office.camera.updateProjectionMatrix();
  });

}

// Reusable
export function resetReusables( ) {
  /**
     * Move camera to "x"
     * Animation: Manual, reusable
     */
  window.virtual_office.tweens.moveCamera = moveCamera();

  /**
    * Rotate camera to "x"
    * Animation: Manual, reusable
    */
  window.virtual_office.tweens.rotateCamera = rotateCamera();

  /**
    * Reset the camera to original position and rotation.
    */
  let cameraRotationX = - (Math.PI / 30) * window.virtual_office.camera.aspect;
  let cameraDefaultPosition = { x: 0, y: 18, z: -20 + (window.virtual_office.room_depth / 2) },
      cameraDefaultRotation = { x: cameraRotationX, y: 0, z: 0 };
  window.virtual_office.tweens.resetCameraPosition = resetCameraPosition( cameraDefaultPosition );
  window.virtual_office.tweens.resetCameraRotation = resetCameraRotation( cameraDefaultRotation );
}

function moveCamera( ) {
  return new TWEEN.Tween(window.virtual_office.camera.position)
    .easing(TWEEN.Easing.Quadratic.InOut) // Use desired easing function
    .onUpdate(() => {
      window.virtual_office.camera.updateProjectionMatrix();
    })
    .onComplete(() => {
      window.virtual_office.moving = false;
      document.dispatchEvent( new CustomEvent( 'office-view-changed' ) );
    });
  ;
}

function rotateCamera( ) {
  return new TWEEN.Tween(window.virtual_office.camera.rotation)
  .easing(TWEEN.Easing.Quadratic.InOut) // Easing function
  .onUpdate(() => {
    window.virtual_office.camera.updateProjectionMatrix();
  })
  .onComplete(() => {
    window.virtual_office.moving = false;
    document.dispatchEvent( new CustomEvent( 'office-view-changed' ) );
  });
}

// Track first run so we can set the initial URL when entering via pokematrix.
let firstTime = true;

// Resets 
function resetCameraPosition( cameraDefaultPosition ) {
  return new TWEEN.Tween(window.virtual_office.camera.position)
  .to(cameraDefaultPosition, 1000)
  .easing(TWEEN.Easing.Quadratic.InOut) // Use desired easing function
  .onUpdate(() => {
    window.virtual_office.camera.updateProjectionMatrix();
  })
    .onComplete(() => {
      window.virtual_office.moving = false;
      if ( window.virtual_office.effectHoverRelease == 'return' ) {
        window.virtual_office.effectHover = null;
        window.virtual_office.effectHoverRelease = null;
      }
      document.dispatchEvent( new CustomEvent( 'office-view-changed' ) );
      if ( firstTime ) {
      firstTime = false;
      if (window.matrix_scene.type == 'button') {
        document.title = 'Open Studios | Perth, Western Australia';
        history.pushState( {}, "", '/' );
      }
    }
  })
  ;
}


function resetCameraRotation( cameraDefaultRotation ) {
  return new TWEEN.Tween(window.virtual_office.camera.rotation)
  .to(cameraDefaultRotation, 1000)
  .easing(TWEEN.Easing.Quadratic.InOut) // Use desired easing function
  .onUpdate(() => {
    window.virtual_office.camera.updateProjectionMatrix();
  })
  ;
}
