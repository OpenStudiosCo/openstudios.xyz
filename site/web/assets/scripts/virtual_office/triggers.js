/**
 * Triggers
 * 
 * Fires custom logic when certain conditions are true in the loop.
 * 
 * Each trigger has a constructing function that returns an object containing a way to update itself.
 */

export function setupTriggers() {
    window.virtual_office.triggers.updateSigns = updateSigns();

    window.virtual_office.triggers.updateBlog = updateBlog();

    window.virtual_office.triggers.updateCat = updateCat();
}

export function updateTriggers( currentTime ) {
    for ( var trigger in window.virtual_office.triggers ) {
        window.virtual_office.triggers[ trigger ].update( currentTime );
    }
}

const tolerance = 0.001;

const volumeWhite = { hex: 0xFFFFFF, rgb: { r: 255, g: 255, b: 255 } };
const volumeCyan = { hex: 0x00EEff, rgb: { r: 0, g: 238, b: 255 } };
const volumePink = { hex: 0xDA68C5, rgb: { r: 218, g: 104, b: 197 } };

function hoverSubject() {
    return window.virtual_office.effectHover || window.virtual_office.hovered;
}

function viewingBlog() {
    if ( window.virtual_office.effectHoverRelease == 'arrive' ) {
        return false;
    }

    const selected = window.virtual_office.selected;
    return !window.virtual_office.moving && selected && ( selected.name == 'corkBoard' || selected.name == 'polaroid' );
}

function fadeVolume( volume, isHovered, active, idle, hoverOpacity ) {
    if ( !volume ) return;

    if ( hoverOpacity == null ) {
        hoverOpacity = window.virtual_office.fast ? 0.85 : 0.32;
    }
    const targetOpacity = isHovered ? hoverOpacity : 0;

    if ( targetOpacity > 0 ) {
        volume.visible = true;
    }

    let opacity = 0;

    volume.traverse( ( child ) => {

        if ( !child.material || !child.material.uniforms || !child.material.uniforms.uOpacity ) return;

        child.material.uniforms.uOpacity.value = interpolateFloatProperty(
            child.material.uniforms.uOpacity.value,
            targetOpacity
        );
        opacity = child.material.uniforms.uOpacity.value;

        const color = isHovered ? active : idle;
        interpolateRgbProperty( child.material.uniforms.uColor.value, color.hex, color.rgb );

    } );

    if ( opacity <= 0.001 ) {
        volume.visible = false;
    }
}

// Updates polaroids on the blog wall / cork board / bulletin board.
function updateBlog( ) {
    return {
        update: ( currentTime ) => {
            const subject = hoverSubject();

            if ( window.virtual_office.scene_objects.blog_sign ) {
                const blogHovered = !viewingBlog() && subject && (
                    subject.name == 'blog_sign'
                    || subject.name == 'corkboardMesh'
                    || subject.name == 'corkBoard'
                    || ( subject.parent && subject.parent.name == 'corkboardMesh' )
                );

                if ( blogHovered ) {

                    // Update emissive color to white.
                    interpolateRgbProperty( window.virtual_office.scene_objects.blog_sign.material.emissive, 0xFFFFFF, { r: 255, g: 255, b: 255 } );

                    // Drop emissive intensity to half for the super bright white.
                    window.virtual_office.scene_objects.blog_sign.material.emissiveIntensity = interpolateFloatProperty( window.virtual_office.scene_objects.blog_sign.material.emissiveIntensity, 0.5 );
                }
                else {
                    // Return to original color.
                    interpolateRgbProperty( window.virtual_office.scene_objects.blog_sign.material.emissive, 0xDA68C5, { r: 218, g: 104, b: 197 } );

                    let targetEmissiveIntensity = Math.min( Math.max( 1 + Math.sin( currentTime / 400 ), 0 ), 1 );

                    // Restore emissive intensity to 1.
                    window.virtual_office.scene_objects.blog_sign.material.emissiveIntensity = targetEmissiveIntensity;

                }

                fadeVolume( window.virtual_office.scene_objects.blogLightBox, blogHovered, volumeWhite, volumePink );
            }

            if (
                window.virtual_office.hovered &&
                window.virtual_office.scene_objects.polaroids && window.virtual_office.scene_objects.polaroids.length == 14
            ) {
                // Rotate a polaroid and show it's title if hovered.
                if ( window.virtual_office.hovered.name == 'polaroid' ) {
                    let polaroidImage = window.virtual_office.hovered.getObjectByName( 'polaroid_image' );
                    polaroidImage.material = polaroidImage.userData.materialActive;

                    if ( window.virtual_office.hovered.material.emissiveIntensity < 0.125 ) {
                        window.virtual_office.hovered.material.emissiveIntensity += 0.125 / 15;
                    }
                    // Rotate back to 0 if it's not close enough to 0.
                    if ( window.virtual_office.hovered.rotation.x != 0 ) {
                        if ( window.virtual_office.hovered.rotation.x > 0.01 ) {
                            window.virtual_office.hovered.rotation.x *= 0.5;
                        }
                        else {
                            window.virtual_office.hovered.rotation.x = 0;
                        }
                    }
                    if ( window.virtual_office.hovered.rotation.z != 0 ) {
                        if ( window.virtual_office.hovered.rotation.z > 0.01 ) {
                            window.virtual_office.hovered.rotation.z *= 0.5;
                        }
                        else {
                            window.virtual_office.hovered.rotation.z = 0;
                        }
                    }
                }

                // Update all the polaroids rotations if they're not currently hovered and on their original rotation.
                window.virtual_office.scene_objects.polaroids.forEach( polaroid => {
                    if (
                        ( window.virtual_office.hovered.uuid != polaroid.uuid ) &&
                        (
                            ( polaroid.material.emissiveIntensity != 0 ) ||
                            ( polaroid.rotation.x != polaroid.userData.original_rotation.x ) ||
                            ( polaroid.rotation.z != polaroid.userData.original_rotation.z )
                        )
                    ) {
                        let polaroidImage = polaroid.getObjectByName( 'polaroid_image' );
                        polaroidImage.material = polaroidImage.userData.materialIdle;

                        if ( Math.abs( polaroid.material.emissiveIntensity ) <= 0.01 ) {
                            polaroid.material.emissiveIntensity = 0;
                        } else {
                            polaroid.material.emissiveIntensity -= 0.125 / 30;
                        }

                        // Update rotation.x
                        if ( Math.abs( polaroid.rotation.x - polaroid.userData.original_rotation.x ) <= 0.01 ) {
                            polaroid.rotation.x = polaroid.userData.original_rotation.x;
                        } else {
                            polaroid.rotation.x += ( polaroid.userData.original_rotation.x - polaroid.rotation.x ) / 30;
                        }
                
                        // Update rotation.z
                        if ( Math.abs( polaroid.rotation.z - polaroid.userData.original_rotation.z ) <= 0.01 ) {
                            polaroid.rotation.z = polaroid.userData.original_rotation.z;
                        } else {
                            polaroid.rotation.z += ( polaroid.userData.original_rotation.z - polaroid.rotation.z ) / 30;
                        }
                    }
                } );

            }
        }
    }
}

// Brights the cat when hovered (including sticky effectHover during portraits travel).
function updateCat() {
    return {
        update: () => {
            const subject = hoverSubject();
            const catMesh = window.virtual_office.scene_objects.cat && ( window.virtual_office.scene_objects.cat.getObjectByName( 'cat' ) || window.virtual_office.scene_objects.cat.children[ 0 ] );

            if ( catMesh && catMesh.material ) {
                if ( subject && subject.name == 'cat' ) {
                    if ( catMesh.material.emissiveIntensity < 0.25 ) {
                        catMesh.material.emissiveIntensity += 0.25 / 15;
                    }
                }
                else if ( catMesh.material.emissiveIntensity > 0.01 ) {
                    catMesh.material.emissiveIntensity -= 0.5 / 30;
                }
                else {
                    catMesh.material.emissiveIntensity = 0;
                }
            }
        }
    };
}

// Brights whatever desk sign is currently hovered over.
function updateSigns() {
    return {
        update: ( currentTime ) => {

            const subject = hoverSubject();

            if (
                window.virtual_office.scene_objects.neon_sign &&
                window.virtual_office.scene_objects.desk_labels && window.virtual_office.scene_objects.desk_labels.length == 4 &&
                window.virtual_office.scene_objects.deskGroup && window.virtual_office.scene_objects.deskGroup.children.length == 12
            ) {


                // Run neon sign update if the TV or neon sign are being hovered.
                const tvHovered = !!( subject && ( subject.name == 'neon_sign' || subject.name == 'tv' || subject.name == 'tvWebGL' ) );

                if ( tvHovered ) {

                    // Update emissive color to white.
                    interpolateRgbProperty( window.virtual_office.scene_objects.neon_sign.material.emissive, 0xFFFFFF, { r: 255, g: 255, b: 255 } );

                    // Drop emissive intensity to half for the super bright white.
                    window.virtual_office.scene_objects.neon_sign.material.emissiveIntensity = interpolateFloatProperty( window.virtual_office.scene_objects.neon_sign.material.emissiveIntensity, 0.5 );
                }
                else {
                    // Return to original color.
                    interpolateRgbProperty( window.virtual_office.scene_objects.neon_sign.material.emissive, 0xDA68C5, { r: 218, g: 104, b: 197 } );

                    let targetEmissiveIntensity = Math.min( Math.max( 1 + Math.sin( currentTime / 400 ), 0 ), 1 );

                    // Restore emissive intensity to 1.
                    window.virtual_office.scene_objects.neon_sign.material.emissiveIntensity = targetEmissiveIntensity;

                }

                fadeVolume( window.virtual_office.scene_objects.tvLightBox, tvHovered, volumeWhite, volumePink );

                // Update each desk and desk item as needed
                window.virtual_office.scene_objects.deskGroup.children.forEach( ( desk ) => {
                    const isHovered = !!( subject &&
                        ( subject.name == 'screen' || subject.name == 'desk_part' || subject.name == 'desk_label' ) &&
                        subject.parent && ( subject.parent.uuid == desk.uuid ) );

                    desk.children.forEach( ( desk_item ) => {

                        if ( desk_item.name == "desk_label" ) {

                            // Changes depend on whether this desk is hovered.
                            if ( isHovered ) {

                                // Update emissive color to white.
                                interpolateRgbProperty( desk_item.material.emissive, 0xFFFFFF, { r: 255, g: 255, b: 255 } );

                            }
                            else {
                                // Return to original color.
                                interpolateRgbProperty( desk_item.material.emissive, 0x00EEff, { r: 0, g: 238, b: 255 } );
                            }
                        }

                        if ( desk_item.name == "ceilLightActual" ) {

                            // Changes depend on whether this desk is hovered.
                            if ( isHovered ) {

                                // Increase light intensity.
                                desk_item.intensity = interpolateFloatProperty( desk_item.intensity,
                                    window.virtual_office.fast ? window.virtual_office.settings.light.fast.desk.active : window.virtual_office.settings.light.highP.desk.active );
                            }
                            else {
                                // Reduce light intensity.
                                desk_item.intensity = interpolateFloatProperty( desk_item.intensity,
                                    window.virtual_office.fast ? window.virtual_office.settings.light.fast.desk.normal : window.virtual_office.settings.light.highP.desk.normal );

                            }

                        }

                        if ( desk_item.name == "ceilLightCone" ) {
                            fadeVolume( desk_item, isHovered, volumeWhite, volumeCyan, window.virtual_office.fast ? 0.425 : 0.16 );
                        }

                        if ( desk_item.name == "ceilLightMesh2" ) {

                            desk_item.children.forEach( ( child ) => {

                                // (light bub curves name is currently "CUBezierCurve006_3")
                                if ( child.name == "CUBezierCurve006_3" ) {

                                    // Changes depend on whether this desk is hovered.
                                    if ( isHovered ) {

                                        // Update emissive color to white.
                                        interpolateRgbProperty( child.material.emissive, 0xFFFFFF, { r: 255, g: 255, b: 255 } );

                                        // Drop emissive intensity to half for the super bright white.
                                        child.material.emissiveIntensity = interpolateFloatProperty( child.material.emissiveIntensity, window.virtual_office.fast ? 1 : 0.5 );

                                    }
                                    else {
                                        // Return to original color.
                                        interpolateRgbProperty( child.material.emissive, 0x00EEff, { r: 0, g: 238, b: 255 } );

                                        // Drop emissive intensity to original.
                                        child.material.emissiveIntensity = interpolateFloatProperty( child.material.emissiveIntensity, 0.25 );
                                    }

                                }
                            } );

                        }

                    } );
                } );


            }
        }
    };
}

function interpolateRgbProperty( property, targetHex, targetRgb ) {

    // Check it's not already on target
    if ( property.getHex() != targetHex ) {

        // get current property rgb from material hex
        const currentRgb = hexToRgb( property.getHex() );

        // Grab interpolated values. 
        const [ colorHex, colorRgb ] = interpolateRgb( currentRgb, targetRgb );

        // Check if within threshold.
        if ( thresholdRgb( currentRgb, colorRgb ) ) {

            // Update property color.
            property.set( `${colorHex.toString( 16 ).toUpperCase().padStart( 6, '0' )}` );

        }

    }

}

function interpolateFloatProperty( property, target ) {

    // Check it's not already on target
    if ( property != target ) {

        const newValue = interpolateFloat( property, target );

        if ( Math.abs( property - newValue ) > tolerance ) {
            property = newValue;
        }

    }

    return property;

}

function thresholdRgb( currentRgb, targetRgb ) {
    const checkThreshold = ( current, target ) => {
        if ( Math.abs( target - current ) >= 1 ) {
            return true;
        }
        else {
            return false;
        }
    };

    const isWithinTolerance = (
        checkThreshold( currentRgb.r, targetRgb.r ) ||
        checkThreshold( currentRgb.g, targetRgb.g ) ||
        checkThreshold( currentRgb.b, targetRgb.b )
    );
    return isWithinTolerance;
}

function interpolateFloat( current, target, seconds = 0.1 ) {
    const updateSpeed = seconds * window.virtual_office.fps;

    current = parseFloat( current );
    target = parseFloat( target );

    // Defensive check for overflow issues.
    if ( current != target ) {
        // Determine the direction of interpolation
        const direction = target >= current ? 1 : -1;
        const step = ( target - current ) / updateSpeed;

        current = direction === 1 ? Math.min( current + step, target ) : Math.max( current + step, target );
    }
    return current;

}

function interpolateRgb( currentRgb, targetRgb, seconds = 0.1 ) {

    // Get new RGB based on the delta / fps
    const newRgb = {
        r: interpolateFloat( currentRgb.r, targetRgb.r, seconds ),
        g: interpolateFloat( currentRgb.g, targetRgb.g, seconds ),
        b: interpolateFloat( currentRgb.b, targetRgb.b, seconds ),
    };

    return [ rgbToHex( Math.ceil( newRgb.r ), Math.ceil( newRgb.g ), Math.ceil( newRgb.b ) ), newRgb ];
}

// Function to convert hex to RGB
function hexToRgb( hex ) {
    const r = ( hex >> 16 ) & 255;
    const g = ( hex >> 8 ) & 255;
    const b = hex & 255;
    return { r, g, b };
}

// Function to convert RGB to hex
const rgbToHex = ( r, g, b ) => '#' + [ r, g, b ].map( x => {
    const hex = x.toString( 16 )
    return hex.length === 1 ? '0' + hex : hex
} ).join( '' );
