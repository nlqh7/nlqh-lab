import * as THREE from 'three';
/** A brief air-compression pulse at the super-flight threshold.
 * One small, reusable ring; no particle or postprocess load spike. */
export class HyperPulse {
  constructor(){
    this.armed=true;this.age=-1;this.count=0;this.ringCount=0;
    const geometry = new THREE.RingGeometry(.62,1,48);
    const material = new THREE.ShaderMaterial({
      uniforms:{uAlpha:{value:0},uPhase:{value:0}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`precision highp float; varying vec2 vUv;uniform float uAlpha,uPhase;
        void main(){vec2 p=(vUv-.5)*2.;float d=length(p);
        float rim=exp(-pow((d-.86)*18.,2.))+.3*exp(-pow((d-.70)*19.,2.));
        float a=rim*(.82+.18*cos(atan(p.y,p.x)*8.+uPhase*6.))*uAlpha;
        gl_FragColor=vec4(vec3(.81,1.13,1.40),a);}`,
      transparent:true, depthWrite:false, depthTest:true,side:THREE.DoubleSide,blending:THREE.NormalBlending,
    });
    this.mesh=new THREE.Mesh(geometry,material);this.mesh.visible=false;this.mesh.renderOrder=22;
    this._axis=new THREE.Vector3(0,0,1);this._p=new THREE.Vector3();
  }
  update(dt,flight){
    const hyper=flight.superBoosting||0;
    if(hyper<.12)this.armed=true;
    if(hyper>.63&&this.armed){this.armed=false;this.age=0;this.count++;}
    if(this.age<0)return;
    this.age+=dt;
    if(this.age<.24)return; // match the air-burst's leading pressure rise and impact
    const t=(this.age-.24)/.48;
    if(t>=1){this.age=-1;this.mesh.visible=false;return;}
    if(!this.mesh.visible){this.mesh.visible=true;this.ringCount++;}
    // Keep the transient air ring near the rider for a readable half-second,
    // trailing backwards as natural airflow expands it.
    this.mesh.position.copy(flight.pos).addScaledVector(flight.fwd,-1.5-t*3.4);
    this.mesh.quaternion.setFromUnitVectors(this._axis,flight.fwd);
    const scale=1.5+12.5*(1-Math.pow(1-t,2.2));
    this.mesh.scale.setScalar(scale);
    this.mesh.material.uniforms.uAlpha.value=.64*Math.pow(1-t,2)*Math.min(1,t*14+.28);
    this.mesh.material.uniforms.uPhase.value=t;
  }
}