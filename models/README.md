# Models

Put original `.glb` or `.gltf` files here and run `npm run models`. Small versions for the game go in
`public/models/`. To load one:

    import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
    import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
    const {scene: model} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/name.glb');
