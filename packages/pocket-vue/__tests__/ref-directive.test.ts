import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { walk } from '../src/walk'
import { createContext } from '../src/context'
import { createApp } from '../src/app'
import { ref } from '../src/directives/ref'
import { nextTick } from '../src/scheduler'

describe('ref directive', () => {
  let container: HTMLElement
  let ctx: any

  beforeEach(() => {
    container = document.createElement('div')
    ctx = createContext()
    ctx.scope.$refs = Object.create(null)
    ctx.scope.$s = (value: any) => value == null ? '' : String(value)
  })

  it('should handle :ref shorthand', () => {
    container.innerHTML = "<div :ref=\"'myRef'\"></div>"

    ctx.scope.$refs = {}
    walk(container, ctx)

    // :ref evaluates its expression; a quoted string is the literal name
    const div = container.querySelector('div')
    expect(div).toBeDefined()
    expect(ctx.scope.$refs.myRef).toBe(div)
  })

  it('should not register :ref when the expression evaluates to undefined', () => {
    container.innerHTML = '<div :ref="myRef"></div>'

    ctx.scope.$refs = {}
    walk(container, ctx)

    expect(Object.keys(ctx.scope.$refs)).toEqual([])
  })

  it('should register a literal ref even when it collides with a named global', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'gallery')
    const div = document.createElement('div')
    div.id = 'gallery'
    try {
      ;(window as any).gallery = div
      container.appendChild(div)
      div.setAttribute('ref', 'gallery')

      ctx.scope.$refs = {}
      walk(container, ctx)

      expect(ctx.scope.$refs.gallery).toBe(div)
    } finally {
      if (original) Object.defineProperty(window, 'gallery', original)
      else delete (window as any).gallery
    }
  })

})

describe('dynamic :ref', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    container.remove()
  })

  it("should register element in $refs", () => {
    container.innerHTML = '<div :ref="\'myRef\'"></div>';

    const app = createApp({});
    app.mount(container);

    expect(app.scope.$refs.myRef).toBeTruthy();
    expect(app.scope.$refs.myRef.tagName).toBe("DIV");
  });

  it("should update ref when expression changes", async () => {
    container.innerHTML = '<div :ref="refName"></div>';

    const app = createApp({ refName: "firstRef" });
    app.mount(container);

    expect(app.scope.$refs.firstRef).toBeTruthy();
    expect(app.scope.$refs.firstRef.tagName).toBe("DIV");

    // Change ref name
    app.scope.refName = "secondRef";
    await nextTick();
    expect(app.scope.$refs.firstRef).toBeNull();
    expect(app.scope.$refs.secondRef).toBeTruthy();
  });

  it("should cleanup old ref when ref changes", async () => {
    container.innerHTML = '<div :ref="refName"></div>';

    const app = createApp({ refName: "firstRef" });
    app.mount(container);

    const element = app.scope.$refs.firstRef;
    expect(element).toBeTruthy();

    // Change ref name
    app.scope.refName = "secondRef";
    await nextTick();

    // Old ref should be cleaned up (Vue 3 sets null rather than deleting)
    expect(app.scope.$refs.firstRef).toBeNull();
    // New ref should be set
    expect(app.scope.$refs.secondRef).toBe(element);
  });

  it("should cleanup ref on unmount", () => {
    container.innerHTML = '<div :ref="\'myRef\'"></div>';

    const app = createApp({});
    app.mount(container);

    const element = app.scope.$refs.myRef;
    expect(element).toBeTruthy();

    // Unmount the app
    app.unmount();

    // Vue 3 sets the ref to null on unmount
    expect(app.scope.$refs.myRef).toBeNull();
  });

  it("should reject the v-ref spelling (Vue 3 has no v-ref directive)", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      container.innerHTML = '<div v-ref="myRef"></div>';

      const app = createApp({});
      app.mount(container);

      // v-ref is not a built-in directive: development error, no registration
      expect(errorSpy).toHaveBeenCalledWith("unknown custom directive v-ref.");
      expect(app.scope.$refs.myRef).toBeUndefined();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("should not delete $refs.undefined on initial mount", () => {
    const $refs: Record<string, any> = { undefined: "keep-me" };
    const el = document.createElement("div");
    ref({
      el,
      get: () => "myRef",
      effect: (fn: () => void) => fn(),
      exp: "myRef",
      arg: undefined,
      modifiers: {},
      ctx: { scope: { $refs } } as any,
    });

    expect($refs.myRef).toBe(el);
    expect($refs.undefined).toBe("keep-me");
  });

  it('releases a string ref when switching to a function ref', async () => {
    container.innerHTML = '<div :ref="currentRef"></div>'
    const app = createApp({ currentRef: 'oldName' })
    app.mount(container)
    const element = container.querySelector('div')!
    expect(app.scope.$refs.oldName).toBe(element)

    const callback = vi.fn()
    app.scope.currentRef = callback
    await nextTick()

    expect(app.scope.$refs.oldName).toBeNull()
    expect(callback).toHaveBeenCalledWith(element, app.scope.$refs)

    app.unmount()
    expect(callback).toHaveBeenLastCalledWith(null, app.scope.$refs)
    expect(app.scope.$refs.oldName).toBeNull()
  })

  it("should call function refs with the element and null on unmount", () => {
    const calls: any[] = [];
    const fn = (el: any, refs: any) => calls.push(el);
    container.innerHTML = '<div :ref="pickRef"></div>';

    const app = createApp({ pickRef: fn });
    app.mount(container);

    const div = container.querySelector("div");
    expect(calls).toEqual([div]);

    app.unmount();
    // Vue 3 invokes the function ref with null on teardown
    expect(calls).toEqual([div, null]);
  });

  it("should collect refs inside v-for into arrays", async () => {
    container.innerHTML =
      '<li v-for="i in 3" ref="item">{{ i }}</li>';

    const app = createApp({});
    app.mount(container);

    const items = app.scope.$refs.item;
    expect(Array.isArray(items)).toBe(true);
    expect(items).toHaveLength(3);
    expect(items[0]).toBe(container.querySelectorAll("li")[0]);
  });

  it("should not clobber a newer element registered under the same key", () => {
    container.innerHTML = '<div :ref="\'name\'"></div>';

    const app = createApp({});
    app.mount(container);

    const first = container.querySelector("div");
    expect(app.scope.$refs.name).toBe(first);

    // simulate a newer element taking the same key before the old
    // element is torn down
    const newer = document.createElement("div");
    app.scope.$refs.name = newer;

    app.unmount();

    // the newer registration survives teardown of the old element
    expect(app.scope.$refs.name).toBe(newer);
  });

  it("should retain ref when effect re-evaluates with unchanged ref name", async () => {
    container.innerHTML = '<div :ref="name"></div>';
    const app = createApp({
      count: 0,
      get name() {
        return this.count >= 0 ? "fixedRef" : "otherRef";
      },
    });
    app.mount(container);

    const div = container.querySelector("div");
    expect(app.scope.$refs.fixedRef).toBe(div);

    app.scope.count++;
    await nextTick();

    expect(app.scope.$refs.fixedRef).toBe(div);
  });
});
