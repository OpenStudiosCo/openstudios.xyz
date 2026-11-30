/**
 * Reusable modular helpers.
 */

import * as THREE from 'three';

/**
 * Use the bounding box to calculate the width of a mesh.
 * 
 * @param {*} mesh 
 * @returns float
 */
export function getMeshWidth( mesh ) {
    mesh.geometry.computeBoundingBox();
    const boundingBox = mesh.geometry.boundingBox;

    // Step 4: Extract dimensions from bounding box
    const width = boundingBox.max.x - boundingBox.min.x;

    return width;
}

export function brightenMaterial( material, amount ) {

  if ( material.map ) {
    // Increase the brightness of the texture
    material.map.magFilter = THREE.LinearFilter; // Ensures smooth interpolation
    material.map.needsUpdate = true; // Update the material
  }

  amount = window.virtual_office.fast ? amount / 4 : amount;

  // Increase the brightness by adjusting the material color
  const brightness = amount; // Increase the value to make it brighter
  material.color.setRGB(
    material.color.r * brightness,
    material.color.g * brightness,
    material.color.b * brightness
  );

  return material;
}
