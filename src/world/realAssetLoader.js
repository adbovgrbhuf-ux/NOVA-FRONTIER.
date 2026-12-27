import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/');
dracoLoader.setDecoderConfig({ type: 'wasm' });
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
const modelPromises = new Map();

export async function loadRealModel(url) {
  if (typeof url !== 'string' || url.trim().length === 0) {
    throw new TypeError('A valid model URL is required.');
  }
  const modelUrl = url.trim();
  if (!modelPromises.has(modelUrl)) {
    modelPromises.set(modelUrl, gltfLoader.loadAsync(modelUrl).then(result => {
      const source = result?.scene;
      if (!source || !source.isObject3D) {
        throw new Error('The loaded asset has no valid 3D scene.');
      }
      return source;
    }).catch(error => {
      // Do not cache failed or malformed assets; a later request may retry.
      modelPromises.delete(modelUrl);
      throw error;
    }));
  }
  const source = await modelPromises.get(modelUrl);
  return cloneSkeleton(source);
}

export function fitModelToSize(model, targetSize) {
  let requestedSize;
  try {
    requestedSize = Number(targetSize);
  } catch {
    return model;
  }
  if (!model || !model.isObject3D || !Number.isFinite(requestedSize) || requestedSize <= 0) return model;
  model.updateMatrixWorld(true);
  let bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const largest = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(largest) || largest <= 0) return model;
  const scaleFactor = requestedSize / largest;
  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return model;
  const scaledX = model.scale.x * scaleFactor;
  const scaledY = model.scale.y * scaleFactor;
  const scaledZ = model.scale.z * scaleFactor;
  if (![scaledX, scaledY, scaledZ].every(Number.isFinite)) return model;
  model.scale.set(scaledX, scaledY, scaledZ);
  model.updateMatrixWorld(true);
  bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.y -= bounds.min.y;
  model.position.z -= center.z;
  model.updateMatrixWorld(true);
  return model;
}
