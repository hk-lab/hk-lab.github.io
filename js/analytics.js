/* HK-Lab GA4 basic consent mode, local code only until explicit consent. */
(function () {
  'use strict';
  var cfg = window.HKLabAnalyticsConfig || {};
  var id = cfg.measurementId || '';
  var paths = /^(?:\/|\/(?:index|events|research|publications|members|access)(?:-j)?\.html|\/info-j\.html)$/;
  var production = cfg.enabled === true && /^G-[A-Z0-9]+$/.test(id) && location.protocol === 'https:' && location.hostname === cfg.productionHost && paths.test(location.pathname);
  var privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  var key = 'hk-lab-ga-consent-v1';
  var active = false, loaded = false;
  var ja = document.documentElement.lang.toLowerCase().indexOf('ja') === 0;
  var denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  var granted = {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  var locationSafe = location.origin + location.pathname;
  var referrerSafe = '';
  try { var r = new URL(document.referrer); if (/^https?:$/.test(r.protocol)) referrerSafe = r.origin + '/'; } catch (_) {}
  function getChoice() { try { var v = JSON.parse(localStorage.getItem(key)); if (v && Date.now() < v.expires && (v.choice === 'yes' || v.choice === 'no')) return v.choice; } catch (_) {} return ''; }
  function remember(choice) { try { localStorage.setItem(key, JSON.stringify({choice:choice, expires:Date.now()+180*86400000})); } catch (_) {} }
  function event(name, params) {
    if (!active || !production || privacySignal) return;
    window.gtag('event', name, Object.assign({send_to:id, page_location:locationSafe, page_referrer:referrerSafe}, params || {}));
  }
  function start() {
    if (!production || privacySignal || active) return;
    if (loaded) { location.reload(); return; }
    window['ga-disable-'+id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent','default',denied);
    window.gtag('set','ads_data_redaction',true);
    window.gtag('set','url_passthrough',false);
    window.gtag('consent','update',granted);
    window.gtag('js',new Date());
    window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:5184000,cookie_update:false,page_location:locationSafe,page_referrer:referrerSafe});
    active = true; loaded = true;
    event('page_view');
    var script=document.createElement('script'); script.async=true; script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id); script.referrerPolicy='origin'; document.head.appendChild(script);
  }
  function stop() {
    active=false;
    if (production) window['ga-disable-'+id]=true;
    if (loaded && window.gtag) window.gtag('consent','update',denied);
    // Delete this host's Analytics cookies (not unrelated site cookies).
    if (production) try { document.cookie.split(';').forEach(function(pair) { var name=pair.split('=')[0].trim(); if (/^_ga(?:_|$)/.test(name)) { document.cookie=name+'=; Max-Age=0; path=/'; document.cookie=name+'=; Max-Age=0; path=/; domain='+location.hostname; } }); } catch (_) {}
  }
  function setup() {
    var footer=document.querySelector('footer') || document.body;
    var button=document.createElement('button');button.type='button';button.className='hk-analytics-settings';button.textContent=ja?'アクセス解析の設定':'Analytics settings';footer.appendChild(button);
    var panel=document.createElement('section');panel.className='hk-analytics-panel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label',button.textContent);
    var heading=document.createElement('h2');heading.textContent=ja?'アクセス解析について':'About analytics';panel.appendChild(heading);
    var p=document.createElement('p');p.textContent=ja?'同意した場合に限り、Google Analytics 4を使用し、閲覧ページ、参照元のドメイン、端末の種類、概略地域、論文・データリンクのクリック、研究分野の選択を集計します。氏名、メール、検索入力、正確な位置情報は収集対象としません。GA4はブラウザー識別子を使用します。広告目的には使用しません。同意はいつでもこの設定から撤回できます。':'Only with your consent, Google Analytics 4 measures page views, referring domain, device type, approximate region, publication/data link clicks and research-topic selections. We do not intentionally collect names, email addresses, search text or precise location. GA4 uses browser identifiers. No advertising use. You may withdraw consent here at any time.';panel.appendChild(p);
    var link=document.createElement('a');link.href='https://policies.google.com/privacy';link.target='_blank';link.rel='noopener noreferrer';link.textContent=ja?'Googleのプライバシーポリシー':'Google Privacy Policy';panel.appendChild(link);
    var status=document.createElement('p');status.className='hk-analytics-status';status.setAttribute('aria-live','polite');panel.appendChild(status);
    var controls=document.createElement('div');controls.className='hk-analytics-controls';panel.appendChild(controls);
    function ctl(label, fn){var b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);controls.appendChild(b);return b;}
    var yes=ctl(ja?'同意する':'Allow',function(){if(!production||privacySignal)return;remember('yes');start();refresh();panel.hidden=true;button.focus();});
    var no=ctl(ja?'同意しない／撤回':'Decline / withdraw',function(){if(production){remember('no');stop();}refresh();panel.hidden=true;button.focus();});
    ctl(ja?'閉じる':'Close',function(){panel.hidden=true;button.focus();});
    function refresh(){yes.disabled=!production||privacySignal;no.disabled=!production;status.textContent=!production?(ja?'試作・停止中：GA4への送信はありません。':'Preview / disabled: no data is sent to GA4.'):privacySignal?(ja?'ブラウザーのプライバシー設定を尊重し、計測を停止しています。':'Analytics is disabled by your browser privacy signal.'):active?(ja?'現在：同意済み':'Current: allowed'):(ja?'現在：計測停止':'Current: not measured');}
    document.body.appendChild(panel);button.addEventListener('click',function(){refresh();panel.hidden=!panel.hidden;if(!panel.hidden)heading.setAttribute('tabindex','-1'),heading.focus();});
    if(production && !privacySignal){if(getChoice()==='yes')start();else if(!getChoice())panel.hidden=false;}
    refresh();
    if(!production)return;
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a[href]'); if(!a || !active || !a.closest('main'))return;
      var href;try{href=new URL(a.href);}catch(_){return;}
      if(href.protocol!=='https:')return;
      var doi=href.pathname.slice(1);
      if((href.hostname==='doi.org'||href.hostname==='dx.doi.org')&&/^10\.\d{4,9}\/[a-z0-9._;()/:+-]{1,150}$/i.test(doi)){
        event(/^10\.17605\/OSF\.IO\//i.test(doi)?'data_click':'doi_click',{publication_doi:doi.toLowerCase()});
      } else if(href.hostname==='osf.io'&&/^\/[a-z0-9]{5}\/?$/i.test(href.pathname)){event('data_click',{osf_id:href.pathname.split('/')[1].toLowerCase()});}
    });
    var topic=document.getElementById('pub-topic');if(topic)topic.addEventListener('change',function(){if(/^(affect|attention|individual|memory|methods|perception|time)$/.test(topic.value))event('topic_select',{research_topic:topic.value});});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
