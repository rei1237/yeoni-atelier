import {analyze} from '../data/album-analysis.js';

self.onmessage=({data:{samples,rate,ticks}})=>{
 try{self.postMessage({analysis:analyze(samples,rate,ticks)})}
 catch{self.postMessage({failed:true})}
};
