// Preserve ark-save-* and ark-meta-* used in the legacy app://ark origin.
function desktopStorage() {
  let backend;
  return {
    async init(){backend=window.localStorage; void backend.length; window.saveNow=null;},
    available21(){return !!backend},
    keysWithPrefix(prefix){return Object.keys(backend).filter(k=>k.startsWith(prefix))},
    getItem(k){return backend.getItem(k)},
    setItem(k,v){backend.setItem(k,String(v))},
    removeItem(k){backend.removeItem(k)},
    async verify20(key,value,meta,info){return !!value && !!info && backend.getItem(key)===value && backend.getItem(meta)===info}
  }
}
