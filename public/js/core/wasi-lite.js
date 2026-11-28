// 브라우저에서 WebAssembly(WASI preview1) 프로그램을 돌리기 위한 최소 WASI 구현.
// 표준 입력은 미리 준 바이트, 표준 출력/오류는 콜백으로 보낸다. 파일 시스템과 네트워크는 없다.
const ERRNO = { SUCCESS: 0, BADF: 8, INVAL: 28, NOSYS: 52, NOENT: 44 };

export class ProcExit extends Error {
  constructor(code) { super(`exit ${code}`); this.code = code; }
}

export function createWasi({ args = ['prog'], env = {}, stdin = new Uint8Array(0), onStdout, onStderr }) {
  let memory = null;
  let stdinPos = 0;
  const enc = new TextEncoder();
  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);
  const argBytes = args.map((a) => enc.encode(`${a}\0`));
  const envBytes = Object.entries(env).map(([k, v]) => enc.encode(`${k}=${v}\0`));

  const listGet = (list) => (ptrs, buf) => {
    const dv = view();
    const mem = bytes();
    let off = buf;
    list.forEach((b, i) => { dv.setUint32(ptrs + i * 4, off, true); mem.set(b, off); off += b.length; });
    return ERRNO.SUCCESS;
  };
  const sizesGet = (list) => (countPtr, sizePtr) => {
    const dv = view();
    dv.setUint32(countPtr, list.length, true);
    dv.setUint32(sizePtr, list.reduce((n, b) => n + b.length, 0), true);
    return ERRNO.SUCCESS;
  };

  const imports = {
    args_get: listGet(argBytes),
    args_sizes_get: sizesGet(argBytes),
    environ_get: listGet(envBytes),
    environ_sizes_get: sizesGet(envBytes),
    fd_write(fd, iovs, iovsLen, nwrittenPtr) {
      if (fd !== 1 && fd !== 2) return ERRNO.BADF;
      const dv = view();
      let total = 0;
      for (let i = 0; i < iovsLen; i++) {
        const ptr = dv.getUint32(iovs + i * 8, true);
        const len = dv.getUint32(iovs + i * 8 + 4, true);
        const chunk = bytes().slice(ptr, ptr + len);
        (fd === 1 ? onStdout : onStderr)(chunk);
        total += len;
      }
      view().setUint32(nwrittenPtr, total, true);
      return ERRNO.SUCCESS;
    },
    fd_read(fd, iovs, iovsLen, nreadPtr) {
      if (fd !== 0) return ERRNO.BADF;
      const dv = view();
      let total = 0;
      for (let i = 0; i < iovsLen && stdinPos < stdin.length; i++) {
        const ptr = dv.getUint32(iovs + i * 8, true);
        const len = dv.getUint32(iovs + i * 8 + 4, true);
        const n = Math.min(len, stdin.length - stdinPos);
        bytes().set(stdin.subarray(stdinPos, stdinPos + n), ptr);
        stdinPos += n;
        total += n;
      }
      view().setUint32(nreadPtr, total, true);
      return ERRNO.SUCCESS;
    },
    fd_close: () => ERRNO.SUCCESS,
    fd_seek: () => ERRNO.NOSYS,
    fd_fdstat_get(fd, statPtr) {
      if (fd > 2) return ERRNO.BADF;
      const dv = view();
      dv.setUint8(statPtr, 2); // character device
      dv.setUint16(statPtr + 2, 0, true);
      dv.setBigUint64(statPtr + 8, 0xffffffffn, true);
      dv.setBigUint64(statPtr + 16, 0xffffffffn, true);
      return ERRNO.SUCCESS;
    },
    fd_fdstat_set_flags: () => ERRNO.SUCCESS,
    fd_prestat_get: () => ERRNO.BADF, // 열 수 있는 폴더가 없다
    fd_prestat_dir_name: () => ERRNO.BADF,
    fd_filestat_get: () => ERRNO.NOSYS,
    path_open: () => ERRNO.NOENT,
    path_filestat_get: () => ERRNO.NOENT,
    proc_exit(code) { throw new ProcExit(code); },
    sched_yield: () => ERRNO.SUCCESS,
    clock_res_get(id, resPtr) { view().setBigUint64(resPtr, 1000n, true); return ERRNO.SUCCESS; },
    clock_time_get(id, precision, timePtr) {
      const ns = id === 0 ? BigInt(Date.now()) * 1000000n : BigInt(Math.round(performance.now() * 1e6));
      view().setBigUint64(timePtr, ns, true);
      return ERRNO.SUCCESS;
    },
    random_get(buf, len) { crypto.getRandomValues(bytes().subarray(buf, buf + len)); return ERRNO.SUCCESS; },
    poll_oneoff: () => ERRNO.NOSYS,
  };

  return {
    /** 모듈이 요구하는 WASI 함수만 골라 넣고, 모르는 함수는 NOSYS를 돌려준다. */
    importsFor(module) {
      const wasi = {};
      for (const imp of WebAssembly.Module.imports(module)) {
        if (imp.module !== 'wasi_snapshot_preview1' || imp.kind !== 'function') continue;
        wasi[imp.name] = imports[imp.name] || (() => ERRNO.NOSYS);
      }
      return { wasi_snapshot_preview1: wasi };
    },
    start(instance) {
      memory = instance.exports.memory;
      try {
        instance.exports._start();
        return 0;
      } catch (e) {
        if (e instanceof ProcExit) return e.code;
        throw e;
      }
    },
  };
}
