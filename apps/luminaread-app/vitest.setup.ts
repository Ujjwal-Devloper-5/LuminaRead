// jsdom does not implement the CSS namespace; foliate-js TTS uses CSS.escape
// (mark[name="…"] lookups). Provide the standard polyfill so those paths work.
//
// Node 25+ defines configurable `localStorage`/`sessionStorage` getters on
// `globalThis` that return `undefined` without `--localstorage-file`, shadowing
// jsdom's Storage objects. Rebind them to instances inheriting from
// `Storage.prototype` so `vi.spyOn(Storage.prototype, ...)` intercepts calls.
const memoryStorageStores = new WeakMap<object, Map<string, string>>();
const getMemoryStore = (instance: object): Map<string, string> => {
  let store = memoryStorageStores.get(instance);
  if (!store) {
    store = new Map();
    memoryStorageStores.set(instance, store);
  }
  return store;
};

if (
  typeof window !== 'undefined' &&
  typeof Storage !== 'undefined' &&
  Number(process.versions.node.split('.')[0]) >= 25
) {
  let patchedPrototype = false;
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, key);
    if (desc?.configurable && desc.get && !desc.value) {
      if (!patchedPrototype) {
        patchedPrototype = true;
        const origGetItem = Storage.prototype.getItem;
        const origSetItem = Storage.prototype.setItem;
        const origRemoveItem = Storage.prototype.removeItem;
        const origClear = Storage.prototype.clear;
        const origKey = Storage.prototype.key;
        const origLenDesc = Object.getOwnPropertyDescriptor(Storage.prototype, 'length');
        Storage.prototype.getItem = function (this: Storage, k: string) {
          if (memoryStorageStores.has(this)) return getMemoryStore(this).get(String(k)) ?? null;
          return origGetItem.call(this, k);
        };
        Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
          if (memoryStorageStores.has(this)) {
            getMemoryStore(this).set(String(k), String(v));
            return;
          }
          origSetItem.call(this, k, v);
        };
        Storage.prototype.removeItem = function (this: Storage, k: string) {
          if (memoryStorageStores.has(this)) {
            getMemoryStore(this).delete(String(k));
            return;
          }
          origRemoveItem.call(this, k);
        };
        Storage.prototype.clear = function (this: Storage) {
          if (memoryStorageStores.has(this)) {
            getMemoryStore(this).clear();
            return;
          }
          origClear.call(this);
        };
        Storage.prototype.key = function (this: Storage, index: number) {
          if (memoryStorageStores.has(this)) {
            return Array.from(getMemoryStore(this).keys())[index] ?? null;
          }
          return origKey.call(this, index);
        };
        Object.defineProperty(Storage.prototype, 'length', {
          configurable: true,
          get(this: Storage) {
            if (memoryStorageStores.has(this)) return getMemoryStore(this).size;
            return origLenDesc?.get?.call(this) ?? 0;
          },
        });
      }
      const instance = Object.create(Storage.prototype) as Storage;
      getMemoryStore(instance);
      Object.defineProperty(globalThis, key, {
        value: instance,
        configurable: true,
        writable: true,
      });
    }
  }
}

const globalWithCSS = globalThis as { CSS?: { escape?: (value: string) => string } };
if (!globalWithCSS.CSS) globalWithCSS.CSS = {};
if (typeof globalWithCSS.CSS.escape !== 'function') {
  globalWithCSS.CSS.escape = (value: string): string => {
    const string = String(value);
    const length = string.length;
    const firstCodeUnit = string.charCodeAt(0);
    let result = '';
    let index = -1;
    while (++index < length) {
      const codeUnit = string.charCodeAt(index);
      if (codeUnit === 0x0000) {
        result += '�';
      } else if (
        (codeUnit >= 0x0001 && codeUnit <= 0x001f) ||
        codeUnit === 0x007f ||
        (index === 0 && codeUnit >= 0x0030 && codeUnit <= 0x0039) ||
        (index === 1 && codeUnit >= 0x0030 && codeUnit <= 0x0039 && firstCodeUnit === 0x002d)
      ) {
        result += '\\' + codeUnit.toString(16) + ' ';
      } else if (index === 0 && length === 1 && codeUnit === 0x002d) {
        result += '\\' + string.charAt(index);
      } else if (
        codeUnit >= 0x0080 ||
        codeUnit === 0x002d ||
        codeUnit === 0x005f ||
        (codeUnit >= 0x0030 && codeUnit <= 0x0039) ||
        (codeUnit >= 0x0041 && codeUnit <= 0x005a) ||
        (codeUnit >= 0x0061 && codeUnit <= 0x007a)
      ) {
        result += string.charAt(index);
      } else {
        result += '\\' + string.charAt(index);
      }
    }
    return result;
  };
}

// jsdom's Blob has no stream(); every WebView the app runs in does.
if (typeof Blob !== 'undefined' && !Blob.prototype.stream) {
  const { arrayBuffer } = Blob.prototype;
  Blob.prototype.stream = function (this: Blob) {
    return new ReadableStream({
      pull: async (controller) => {
        controller.enqueue(new Uint8Array(await arrayBuffer.call(this)));
        controller.close();
      },
    });
  } as Blob['stream'];
}

// matchMedia mock
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// jsdom reports these unimplemented methods to its virtual console even when
// the calling test passes. Tests that need media behavior replace them locally.
if (typeof HTMLMediaElement !== 'undefined') {
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  HTMLMediaElement.prototype.pause = () => {};
  HTMLMediaElement.prototype.load = () => {};
}

// Unit tests never reach the LuminaRead Voice API: a controller built for a
// signed-out reader would otherwise fetch the voice catalog over the network.
// Nor the app's own origin: happy-dom resolves a relative URL such as i18n's
// /locales/en/translation.json against http://localhost:3000 and connects,
// so a running dev server would answer. It fails here as Node's fetch fails
// on a relative URL under jsdom. Tests that exercise a request spy on fetch
// themselves.
if (typeof globalThis.fetch === 'function') {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('/tts/luminaread')) {
      return Promise.resolve(Response.json({ error: 'NOT_CONFIGURED' }, { status: 503 }));
    }
    if (
      url.startsWith('/') ||
      (typeof location !== 'undefined' && url.startsWith(location.origin))
    ) {
      return Promise.reject(new TypeError(`Failed to parse URL from ${url}`));
    }
    return realFetch(input, init);
  };
}
