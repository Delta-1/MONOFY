class MonofyPCMRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer=new Float32Array(1024);
    this.pos=0;
  }
  process(input) {
    const samples=input[0]?.[0];
    if(!samples)return true;
    for(let i=0;i<samples.length;i++){
      this.buffer[this.pos++]=samples[i];
      if(this.pos===this.buffer.length){
        this.port.postMessage(this.buffer,[this.buffer.buffer]);
        this.buffer=new Float32Array(1024);
        this.pos=0;
      }
    }
    // The microphone is never copied to the output (no monitor/echo).
    return true;
  }
}
registerProcessor('monofy-pcm-recorder',MonofyPCMRecorder);
