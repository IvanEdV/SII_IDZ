Promise.try ??= (fn,...args)=>new Promise(resolve=>resolve(fn(...args)))
Uint8Array.prototype.toHex ??= function(){return Array.from(this,n=>n.toString(16).padStart(2,'0')).join('')}
