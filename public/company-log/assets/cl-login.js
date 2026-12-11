/* Company Log — 사이트 로그인 (사용자 요청 2026-12-07: 처음 접속할 때 아이디·비밀번호, 사용자마다 편입·관심 따로)

   아이디·비밀번호는 PC 의 company_log_manage.json 에서 사용자가 직접 관리하고, tools/write_lock.py 가 사용자마다
   확인용 값(PBKDF2-SHA256)과 목록 폴더(dir)만 data/wlock.json 에 올린다. 이 스크립트는 넣은 비밀번호로 같은 계산을 해 맞는지 본다.
   한 번 들어오면 이 기기(localStorage 'cl_user')에 기억 — 머리줄 [로그아웃] 전까지. 비밀번호를 바꾸면(확인값이 바뀌면) 다시 묻는다.
   window.CL_USER = Promise<{id, dir}> — 화면 코드가 사용자별 파일(data/<dir>/watch.json …)을 읽기 전에 기다린다.
   cl-data.js(토큰·비공개 저장소 읽기) 다음에 불러야 한다. 다른 화면 안에 들어간 칸(iframe)에서는 창을 띄우지 않고 기억만 읽는다.
   한계: 사이트 입장 토큰(rv_pat)을 가진 사람이 개발자 도구로 우회하는 것까지는 못 막는다(정적 사이트). */
(function () {
  'use strict';
  if (window.CL_USER) return;
  var KEY = 'cl_user';
  var inFrame = false; try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  window.clLogout = function () { try { localStorage.removeItem(KEY); sessionStorage.removeItem('cl_w_ok'); } catch (e) {} location.reload(); };

  async function pwOk(pw, u, it) {
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    var bits = await crypto.subtle.deriveBits({name: 'PBKDF2', salt: Uint8Array.from(atob(u.s), function (c) { return c.charCodeAt(0); }), iterations: it, hash: 'SHA-256'}, base, 256);
    return btoa(String.fromCharCode.apply(null, new Uint8Array(bits))) === u.h;
  }
  var LOGO = '<svg class="cll-logo" viewBox="0 0 24 24" aria-hidden="true"><style>.ic-cl-t{fill:none}.ic-cl-w{stroke:#2b2a26}.ic-cl-a{stroke:#d23f37}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .ic-cl-t{fill:#2b2a26}:root:not([data-theme="light"]) .ic-cl-w{stroke:#f4efe4}:root:not([data-theme="light"]) .ic-cl-a{stroke:#e5615a}}:root[data-theme="dark"] .ic-cl-t{fill:#2b2a26}:root[data-theme="dark"] .ic-cl-w{stroke:#f4efe4}:root[data-theme="dark"] .ic-cl-a{stroke:#e5615a}</style><rect class="ic-cl-t" width="24" height="24" rx="5" fill="#2b2a26"/><g fill="none" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(2.4 2.6) scale(.8)" stroke-width="2"><path d="M4 21V5.5L11 3v18M11 21V9l7 2.2V21M2.5 21h19" stroke="#f4efe4" class="ic-cl-w"/><path d="M7 8v.1M7 11.5v.1M7 15v.1M14.5 14v.1M14.5 17.5v.1" stroke="#f4efe4" class="ic-cl-w" stroke-width="2.4"/><path d="M3 15.5l5-4 4 2.5 8.5-8M16.5 6h4v4" stroke="#e5615a" class="ic-cl-a" stroke-width="2.6"/></g></g></svg>';

  function gate(L) {
    return new Promise(function (resolve) {
      function build() {
        var st = document.createElement('style');
        st.textContent =
          '#clLogin{position:fixed;inset:0;z-index:9998;display:flex;align-items:flex-start;justify-content:center;padding:14vh 16px 16px;background:var(--bg,#fffffc);color:var(--text,#0b0b0c);font-family:"Pretendard Variable",Pretendard,-apple-system,"Malgun Gothic",sans-serif}' +
          '#clLogin .cll-box{width:min(380px,100%);border:1px solid var(--line,#e4e3df);border-radius:14px;background:var(--bg,#fffffc);box-shadow:0 20px 60px rgba(0,0,0,.12);overflow:hidden}' +
          '#clLogin .cll-hd{display:flex;align-items:center;gap:8px;padding:14px 18px;border-bottom:1px solid var(--line,#e4e3df);font-size:17px;font-weight:700}' +
          '#clLogin .cll-logo{width:22px;height:22px;flex:none}' +
          '#clLogin form{display:flex;flex-direction:column;gap:12px;padding:18px}' +
          '#clLogin label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:var(--text-2,#555)}' +
          '#clLogin input{width:100%;box-sizing:border-box;padding:10px 16px;font:inherit;font-size:15px;font-weight:400;border:1px solid var(--line,#e4e3df);border-radius:99px;background:var(--bg,#fffffc);color:var(--text,#0b0b0c)}' +
          '#clLogin input:focus{outline:none;border-color:var(--text-2,#555)}' +
          '#clLogin .cll-err{margin:-4px 0 0;font-size:13px;font-weight:600}#clLogin .cll-err::before{content:"\\26A0  "}' +
          '#clLogin button{margin-top:4px;padding:11px;font:inherit;font-size:15px;font-weight:700;border:0;border-radius:99px;background:var(--text,#0b0b0c);color:var(--bg,#fffffc);cursor:pointer}' +
          '#clLogin button:disabled{opacity:.5}';
        var d = document.createElement('div');
        d.id = 'clLogin';
        d.innerHTML = '<div class="cll-box" role="dialog" aria-modal="true" aria-labelledby="cllT"><div class="cll-hd">' + LOGO + '<span id="cllT">로그인</span></div>' +
          '<form><label>아이디<input name="u" type="text" autocomplete="username" spellcheck="false" autocapitalize="off"></label>' +
          '<label>비밀번호<input name="p" type="password" autocomplete="current-password"></label>' +
          '<p class="cll-err" hidden></p><button>확인</button></form></div>';
        document.head.appendChild(st);
        document.body.appendChild(d);
        document.documentElement.style.overflow = 'hidden';
        var f = d.querySelector('form'), err = d.querySelector('.cll-err'), btn = d.querySelector('button');
        f.addEventListener('submit', async function (e) {
          e.preventDefault(); btn.disabled = true; err.hidden = true;
          var id = f.u.value.trim(), u = L.users[id];
          var ok = u && await pwOk(f.p.value, u, L.it);
          btn.disabled = false;
          if (!ok) { err.textContent = '아이디 또는 비밀번호가 달라요'; err.hidden = false; f.p.select(); return; }
          save({id: id, h: u.h.slice(0, 12)});
          d.remove(); st.remove(); document.documentElement.style.overflow = '';
          resolve({id: id, dir: u.dir || ''});
        });
        setTimeout(function () { f.u.focus(); }, 50);
      }
      if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
    });
  }

  window.CL_USER = (async function () {
    var me = load();
    // Industry Log 는 window.CL_WLOCK = '../company-log/data/wlock.json' 을 넣고 부른다(12-11 읽음 표시)
    var L = await fetch(window.CL_WLOCK || 'data/wlock.json', {cache: 'no-cache'}).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    if (!L || !L.users || !Object.keys(L.users).length) {      // 사용자 등록 전이거나 못 읽음 → 예전처럼 주 사용자로
      return me ? {id: me.id, dir: me.dir || ''} : {id: '', dir: ''};
    }
    var u = me && L.users[me.id];
    if (u && u.h.slice(0, 12) === me.h) return {id: me.id, dir: u.dir || ''};
    if (inFrame) return {id: '', dir: ''};                     // 칸 안에서는 창 안 띄움 (바깥 화면이 로그인시킴)
    try { localStorage.removeItem(KEY); } catch (e) {}
    return gate(L);
  })();
})();
