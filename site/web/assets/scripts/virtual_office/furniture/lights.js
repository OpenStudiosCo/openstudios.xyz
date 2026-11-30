import * as THREE from 'three';

import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

import { brightenMaterial } from '../helpers.js';

// Create the About Us neon sign.
export function createNeonSign( text, callback ) {
  const loader = new FontLoader();

  loader.load( '/assets/fonts/Stigmature.json', ( font ) => {

    const textGeometry = new TextGeometry( text, {
      font: font,
      size: 2.7,
      depth: 0.15,
      curveSegments: 4
    } );

    // Create the emissive material for the text
    var textMaterial = new THREE.MeshPhongMaterial( { color: 0xffffff, emissive: 0xDA68C5, emissiveIntensity: 1 } );

    // Create the "About Us" sign mesh
    var signMesh = new THREE.Mesh( textGeometry, textMaterial );

    const lightActual = new THREE.SpotLight( 0xDA68C5,
      window.virtual_office.fast ?
        window.virtual_office.settings.light.fast.neonSign.normal :
        window.virtual_office.settings.light.highP.neonSign.normal
    );
    lightActual.intensity = Math.PI;
    lightActual.position.set( 5.5, 0.25, 5 ); // Set the position of the light
    lightActual.castShadow = true;

    //Set up shadow properties for the light
    // lightActual.shadow.mapSize.width = 32; // default
    // lightActual.shadow.mapSize.height = 32; // default

    if ( window.virtual_office.debug ) {
      const helper = new THREE.CameraHelper( lightActual.shadow.camera );
      window.virtual_office.scene.add( helper );
      // Create a directional light helper
      const lightHelper = new THREE.SpotLightHelper( lightActual, 5 ); // The second parameter is the size of the helper
      window.virtual_office.scene.add( lightHelper );
    }

    signMesh.add( lightActual );

    signMesh.layers.set( 11 );

    // Add the sign to the scene
    callback( signMesh );
    window.virtual_office.loaders.stats.fonts.loaded++;
  } );
}

/**
 * Load the ceiling fixture, add a SpotLight aimed at the desk screen,
 * and attach the soft hover volume cone.
 *
 * @param { THREE.Group } deskGroup
 * @param { THREE.Object3D } screen
 */
export async function createDeskCeilingLight( deskGroup, screen ) {
  await window.virtual_office.loaders.gtlf.load( '/assets/models/Ceiling Light.glb', async function ( glb ) {
    let object = glb.scene.children[ 0 ];
    object.scale.setScalar( 1 );
    window.desk = object;
    let amount = window.virtual_office.fast ? 120 : 60;

    object.traverse( function ( child ) {

      if ( child.isMesh ) {

        child.castShadow = true;

        brightenMaterial( child.material, amount );

        if ( child.name == "CUBezierCurve006_3" ) {

          // Create the overhead office light material
          var lightMaterial = new THREE.MeshPhongMaterial( {
            color: 0xffffff,
            emissive: 0x00EEff,
            emissiveIntensity: 1,
            shininess: 200
          } );

          child.position.y = 0.05;

          child.material = lightMaterial;

          child.layers.set( 11 );
        }

      }

    } );
    object.position.set( 0, 2.5, 0 );
    object.name = "ceilLightMesh2";
    deskGroup.add( object );
    window.virtual_office.loaders.stats.gtlf.loaded++;
  } );

  const lightActual = new THREE.SpotLight( 0x00EEff,
    window.virtual_office.fast ?
      window.virtual_office.settings.light.fast.desk.normal :
      window.virtual_office.settings.light.highP.desk.normal
  ); // Color: white
  lightActual.castShadow = true;
  lightActual.name = "ceilLightActual";

  lightActual.target = screen;

  deskGroup.add( lightActual );

  // Soft cone of light from the shade opening down onto the desktop.
  // Reads the hover state when bloom is off.
  deskGroup.add( createDeskLightCone() );
}

// Sized in desk-local units (the desk group is scaled later).
// Apex sits in the shade. The base and pool land on the floor.
const deskLightConeApexY = 2.15;
const deskLightConeBaseY = -0.45;
const deskLightConeRadius = 0.9;

let deskLightConeGeometry;
let deskLightPoolGeometry;

const deskLightVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4( position, 1.0 );
    vNormalW = normalize( mat3( modelMatrix ) * normal );
    vViewDir = cameraPosition - worldPos.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;

// Cone uv.y is 1 at the lamp and 0 at the floor.
const deskLightConeFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    float along = clamp( vUv.y, 0.0, 1.0 );
    float facing = abs( dot( normalize( vNormalW ), normalize( vViewDir ) ) );
    // Fade the silhouette so the two sides overlap into a soft cone, not a hard triangle.
    float beam = mix( 0.18, 0.4, pow( along, 0.7 ) );
    float alpha = beam * smoothstep( 0.0, 0.4, facing ) * uOpacity;
    if ( alpha < 0.004 ) discard;
    gl_FragColor = vec4( uColor, alpha );
  }
`;

// Solid where the box meets the source, fading to nothing at the larger open end.
const deskLightBoxFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    float along = clamp( vUv.y, 0.0, 1.0 );
    float beam = pow( along, 1.2 ) * 0.435;
    float alpha = beam * uOpacity;
    if ( alpha < 0.004 ) discard;
    gl_FragColor = vec4( uColor, alpha );
  }
`;

// Radial falloff across the floor, bright in the middle.
const deskLightPoolFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    float radial = clamp( length( vUv - vec2( 0.5 ) ) * 2.0, 0.0, 1.0 );
    float alpha = pow( 1.0 - radial, 1.8 ) * uOpacity * 0.7;
    if ( alpha < 0.004 ) discard;
    gl_FragColor = vec4( uColor, alpha );
  }
`;

function createDeskLightMaterial( fragmentShader ) {
  return new THREE.ShaderMaterial( {
    uniforms: {
      uColor: { value: new THREE.Color( 0x00EEff ) },
      uOpacity: { value: 0 }
    },
    vertexShader: deskLightVertexShader,
    fragmentShader: fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  } );
}

/**
 * Cone of light under an overhead desk lamp, continuing down to the floor.
 * Opacity and colour are driven from the desk hover update.
 *
 * @returns { THREE.Group }
 */
export function createDeskLightCone() {
  const height = deskLightConeApexY - deskLightConeBaseY;

  if ( !deskLightConeGeometry ) {
    deskLightConeGeometry = new THREE.ConeGeometry( deskLightConeRadius, height, 48, 1, true );
    deskLightConeGeometry.translate( 0, ( deskLightConeApexY + deskLightConeBaseY ) / 2, 0 );

    deskLightPoolGeometry = new THREE.CircleGeometry( deskLightConeRadius, 48 );
    deskLightPoolGeometry.rotateX( - Math.PI / 2 );
  }

  const ignoreRaycast = function () {};

  const cone = new THREE.Mesh( deskLightConeGeometry, createDeskLightMaterial( deskLightConeFragmentShader ) );
  cone.castShadow = false;
  cone.receiveShadow = false;
  cone.renderOrder = 5;
  cone.raycast = ignoreRaycast;

  const pool = new THREE.Mesh( deskLightPoolGeometry, createDeskLightMaterial( deskLightPoolFragmentShader ) );
  pool.position.y = deskLightConeBaseY;
  pool.castShadow = false;
  pool.receiveShadow = false;
  pool.renderOrder = 6;
  pool.raycast = ignoreRaycast;

  const group = new THREE.Group();
  group.name = "ceilLightCone";
  group.add( cone );
  group.add( pool );
  group.visible = false;
  group.raycast = ignoreRaycast;

  return group;
}

/**
 * Open box of light extruded from a rectangle's edges.
 * Local +Z points out from the surface. uv.y is 1 at the surface.
 *
 * @param { Number } width
 * @param { Number } height
 * @param { Number } depth
 * @returns { THREE.Group }
 */
export function createEdgeLightBox( width, height, depth, flare = 1.5 ) {
  const hw = width / 2;
  const hh = height / 2;
  // Open end is larger than the source so the volume reads as a cast.
  const ow = hw * flare;
  const oh = hh * flare;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  // a,b sit on the surface (uv.y = 1). d,c are the outer edge (uv.y = 0).
  function addWall( ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz ) {
    const base = positions.length / 3;
    positions.push( ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz );
    for ( let i = 0; i < 4; i++ ) normals.push( nx, ny, nz );
    uvs.push( 0, 1, 1, 1, 1, 0, 0, 0 );
    indices.push( base, base + 1, base + 2, base, base + 2, base + 3 );
  }

  addWall( -hw, -hh, 0, -hw, hh, 0, -ow, oh, depth, -ow, -oh, depth, -1, 0, 0 );
  addWall( hw, hh, 0, hw, -hh, 0, ow, -oh, depth, ow, oh, depth, 1, 0, 0 );
  addWall( -hw, hh, 0, hw, hh, 0, ow, oh, depth, -ow, oh, depth, 0, 1, 0 );
  addWall( hw, -hh, 0, -hw, -hh, 0, -ow, -oh, depth, ow, -oh, depth, 0, -1, 0 );

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( positions, 3 ) );
  geometry.setAttribute( 'normal', new THREE.Float32BufferAttribute( normals, 3 ) );
  geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( uvs, 2 ) );
  geometry.setIndex( indices );

  const ignoreRaycast = function () {};
  const mesh = new THREE.Mesh( geometry, createDeskLightMaterial( deskLightBoxFragmentShader ) );
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 5;
  mesh.raycast = ignoreRaycast;

  const group = new THREE.Group();
  group.name = "edgeLightBox";
  group.add( mesh );
  group.visible = false;
  group.raycast = ignoreRaycast;

  return group;
}
