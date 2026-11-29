// Compare against the real DOM, so external live-value updates remain visible.
export function setText(el,value){const text=String(value??'');if(el.textContent!==text)el.textContent=text;}
export function setProperty(el,name,value){if(el[name]!==value)el[name]=value;}
export function setStyle(el,name,value){if(el.style[name]!==value)el.style[name]=value;}
export function setAttribute(el,name,value){const text=String(value);if(el.getAttribute(name)!==text)el.setAttribute(name,text);}
export function setHTML(el,html){if(el.innerHTML!==html)patchHTML(el,html);}
function key(node){if(node.nodeType!==1)return null;const id=node.getAttribute('data-ui-key')||node.id||node.getAttribute('data-rating-actor')||node.getAttribute('data-disclosure');if(id)return node.tagName+':'+id;
 if(node.hasAttribute('data-do'))return node.tagName+':'+node.getAttribute('data-do')+':'+node.getAttribute('data-value');return null;
}
function compatible(a,b){return a&&a.nodeType===b.nodeType&&(a.nodeType!==1||a.tagName===b.tagName&&a.namespaceURI===b.namespaceURI);}
function patchNode(node,wanted){
 if(node.isEqualNode(wanted))return;
 if(node.nodeType!==1){if(node.nodeValue!==wanted.nodeValue)node.nodeValue=wanted.nodeValue;return;}
 for(const attr of [...node.attributes])if(!wanted.hasAttributeNS(attr.namespaceURI,attr.localName))node.removeAttributeNS(attr.namespaceURI,attr.localName);
 for(const attr of wanted.attributes)if(node.getAttributeNS(attr.namespaceURI,attr.localName)!==attr.value)node.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
 patchChildren(node,wanted);
}
function patchChildren(parent,wanted){
 const old=[...parent.childNodes],keyed=new Map();for(const n of old){const k=key(n);if(k&&!keyed.has(k))keyed.set(k,n);}const used=new Set();let cursor=parent.firstChild;
 for(const next of wanted.childNodes){const k=key(next);let node=k?keyed.get(k):cursor;
  if(used.has(node)||!compatible(node,next)||!k&&key(node))node=null;
  if(node){patchNode(node,next);}else node=next.cloneNode(true);
  if(node!==cursor)parent.insertBefore(node,cursor);used.add(node);cursor=node.nextSibling;
 }
 for(const n of old)if(!used.has(n)&&n.parentNode===parent)parent.removeChild(n);
}
const templates=new WeakMap();
export function patchHTML(root,html){let entry=templates.get(root);if(!entry||entry.html!==html){const template=root.ownerDocument.createElement('template');template.innerHTML=html;entry={html,template};templates.set(root,entry);}patchChildren(root,entry.template.content);}
