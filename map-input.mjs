// Normalized position inside a centered image displayed with object-fit: contain.
// Bounds and pointer coordinates are CSS pixels; borders/padding are excluded.
export function containedImagePoint(clientX,clientY,bounds,imageWidth,imageHeight,insets={}){
  const left=bounds.left+(insets.left||0),top=bounds.top+(insets.top||0);
  const width=bounds.width-(insets.left||0)-(insets.right||0);
  const height=bounds.height-(insets.top||0)-(insets.bottom||0);
  if(width<=0||height<=0||imageWidth<=0||imageHeight<=0)return null;
  const scale=Math.min(width/imageWidth,height/imageHeight);
  const drawnWidth=imageWidth*scale,drawnHeight=imageHeight*scale;
  const x=(clientX-left-(width-drawnWidth)/2)/drawnWidth;
  const y=(clientY-top-(height-drawnHeight)/2)/drawnHeight;
  return x<0||x>1||y<0||y>1?null:{x,y};
}

export function mapCanvasPoint(canvas,clientX,clientY){
  const style=getComputedStyle(canvas),insets={};
  for(const side of ['Left','Top','Right','Bottom']){
    insets[side.toLowerCase()]=(parseFloat(style['border'+side+'Width'])||0)+(parseFloat(style['padding'+side])||0);
  }
  return containedImagePoint(clientX,clientY,canvas.getBoundingClientRect(),canvas.width,canvas.height,insets);
}
// Left-click always orders movement, even over a painted character marker.
export const worldMapAction=(actor,observing=false,button=0)=>button===2||observing?(actor?'inspect':'none'):'move';
