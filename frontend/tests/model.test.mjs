import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as tf from '@tensorflow/tfjs';

test('bundled model loads and predicts a normalized 345-class distribution',async()=>{
  const dir=new URL('../public/models/doodlenet/',import.meta.url);
  const model=JSON.parse(fs.readFileSync(new URL('model.json',dir),'utf8'));
  const weightSpecs=model.weightsManifest.flatMap(g=>g.weights);
  const raw=Buffer.concat(model.weightsManifest.flatMap(g=>g.paths.map(p=>fs.readFileSync(new URL(p,dir)))));
  const net=await tf.loadLayersModel(tf.io.fromMemory({modelTopology:model.modelTopology,weightSpecs,weightData:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)}));
  const inputs=tf.zeros([2,28,28,1]);
  const output=net.predict(inputs);
  try {
    assert.deepEqual(output.shape,[2,345]);
    const probabilities=await output.data();
    for(let batch=0;batch<2;batch++){
      const p=probabilities.slice(batch*345,(batch+1)*345);
      assert.ok(p.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
      assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<0.0001);
    }
  } finally {inputs.dispose();output.dispose();net.dispose();}
});
