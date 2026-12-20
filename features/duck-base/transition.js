(() => {
  const patchVersion = Number(document.getElementById('home-ui').dataset.contentVersion);
  if (Number.isSafeInteger(patchVersion) && patchVersion > 0) {
    try {
      const key = 'duck.base.lastShownPatch';
      if (localStorage.getItem(key) !== String(patchVersion)) {
        toast(duckText('อัปเดตแพตช์ฐาน ') + patchVersion + duckText(' แล้ว'));
        localStorage.setItem(key, String(patchVersion));
      }
    } catch (_) {}
  }
  let opener;
  let queuedService;
  let googleLink = null;
  function openService(button, entry, rewards) {
    if (window.duckViewingPanel) return;
    if (navigator.onLine === false && (entry === 'shop' || entry === 'checkin')) {
      toast(entry === 'shop' ? duckText('ต่ออินเทอร์เน็ตเพื่อเปิดร้านค้า') : duckText('ต่ออินเทอร์เน็ตเพื่อเช็กอิน')); return;
    }
    if ((entry === 'checkin' || entry === 'account') && baseOwner === 'guest' && !rewards && canFacebook()) {
      openSheet(duckText('บัญชี'),body => {
        addLinkButton(body);
        const other=h('button','btn',duckText('บัญชี'));
        other.onclick=()=>openService(other,'account',true);
        body.append(other);
      }); return;
    }
    if (entry === 'checkin' && baseOwner === 'guest') {
      startGoogleLink(button);
      return;
    }
    if (entry === 'wallet' && !rewards) { openWallet(); return; }
    if (paymentOpen) { queuedService = {button, entry}; return; }
    if (entry === 'wallet' && navigator.onLine !== false && D.duckPurchase) { openPurchase(); return; }
    opener = button;
    if (!writeSave()) { toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    if (baseOwner === 'guest') localStorage.setItem('duck.linkingGuest','1');
    DuckHost.openPlayerPanel(entry);
  }
  document.getElementById('duck-language-shortcut').onclick = function () {
    openSheet(duckText('ภาษา'), body => duckLanguageMenu(body, writeSave));
  };
  document.querySelectorAll('[data-home-service]').forEach(button => {
    button.onclick = () => openService(button, button.dataset.homeService);
  });
  window.duckPlayerSettings = function (body) {
    const group = document.getElementById('duck-player-actions').content.cloneNode(true);
    group.querySelectorAll('[data-service]').forEach(button => {
      button.onclick = () => openService(button, button.dataset.service);
    });
    if (baseOwner === 'guest') addLinkButton(group);
    body.prepend(group);
  };

  const walletButton = document.getElementById('duck-wallet-shortcut');
  const baseOwner = SAVE_KEY.slice('duckwar.save.v1.'.length);
  let accountBalance = null;
  let confirmedBalance = null;
  let visibleTotal;
  let paymentOpen = false;
  let paymentTimer;
  let sentPurchase;
  let budgetRequest;
  let linkRequest;
  let waitingPurchase = false;
  let syncTimer;
  // Confirm the signed-in wallet once per launch, including players whose bonus was already granted.
  let walletChecked = false;
  let linkRetryTimer;
  let retryDelay = 1200;
  function scheduleLink(delay = retryDelay) {
    if (baseOwner === 'guest' || walletChecked || linkRetryTimer || navigator.onLine === false || document.hidden) return;
    linkRetryTimer = setTimeout(() => {
      linkRetryTimer = null;
      openPurchase();
    }, delay);
  }
  function walletOwner() { return JSON.parse(NovaCloud.accountInfo()).id || ''; }
  // May be negative: an instant spend the account later declined is owed back from future DUCK.
  function baseCoins() { return Math.floor(D.res.coin || 0); }
  function reserveLeft() {
    const b = D.duckBudget;
    return b && b.mode !== 'reserve' ? b.amount - b.spent : 0;
  }
  function availableOnDevice() {
    return Math.max(0, baseCoins() + (D.duckBudget && D.duckBudget.mode === 'active' ? reserveLeft() : 0));
  }
  function openWallet() {
    openSheet(duckText('กระเป๋าเพชร'), body => {
      const total = window.duckAvailable(), b = D.duckBudget;
      body.appendChild(h('b','', (total === null ? duckText('ใช้ในฐานออฟไลน์ได้ ') + localSpendable().toLocaleString() : duckText('ยอดรวมล่าสุด ') + total.toLocaleString()) + duckText(' เพชร')));
      if (baseOwner !== 'guest' && accountBalance !== null) {
        body.append(h('p','',duckText('บัญชี') + ' ' + accountBalance.toLocaleString() + ' · ' +
          duckText('ในฐาน') + ' ' + (baseCoins() + reserveLeft()).toLocaleString()));
      }
      if (baseOwner === 'guest') addLinkButton(body);
      else if (b && b.mode === 'active') {
        const release = h('button','btn',duckText('คืนวงเงินที่เหลือเข้าบัญชี'));
        release.onclick = returnBudget; body.append(release);
      } else if (D.duckPurchase || b) {
        const retry = h('button','btn',duckText('ตรวจรายการเดิม'));
        retry.onclick = openPurchase; body.append(retry);
      }
      if (baseOwner !== 'guest' && navigator.onLine !== false) {
        const rewards = h('button','btn',duckText('กระเป๋าบัญชีและรางวัลการบุก'));
        rewards.onclick = () => openService(rewards,'wallet',true); body.append(rewards);
      }
    });
  }
  const nameForm = $('base-name-form');
  const nameButton = nameForm.querySelector('[type="submit"]');
  const hint = $('base-name-hint');
  const choiceText = {
  "th": [
    "เล่นแบบผู้เยี่ยมชม",
    "เชื่อมบัญชีครั้งแรก รับสูงสุด {n} เพชร",
    "ติดตั้งผ่านลิงก์นี้แล้วเชื่อมบัญชีเพื่อรับโบนัสอัตโนมัติในรุ่น 69 ขึ้นไป"
  ],
  "en": [
    "Play as guest",
    "Link for the first time for up to {n} diamonds",
    "Install from this link and sign in for an automatic bonus on version 69 or later."
  ],
  "id": [
    "Main sebagai tamu",
    "Tautkan akun pertama kali, dapatkan hingga {n} berlian",
    "Instal dari tautan ini dan masuk untuk bonus otomatis mulai versi 69."
  ],
  "es-419": [
    "Jugar como invitado",
    "Vincula por primera vez y recibe hasta {n} diamantes",
    "Instala desde este enlace e inicia sesión para recibir el bono automático desde la versión 69."
  ],
  "pt-BR": [
    "Jogar como visitante",
    "Vincule pela primeira vez e ganhe até {n} diamantes",
    "Instale pelo link e entre para receber o bônus automático a partir da versão 69."
  ],
  "hi": [
    "अतिथि के रूप में खेलें",
    "पहली बार खाता जोड़ें और {n} तक हीरे पाएँ",
    "इस लिंक से इंस्टॉल करके लॉग इन करें। संस्करण 69 से बोनस अपने आप मिलेगा।"
  ],
  "zh-Hans": [
    "游客试玩",
    "首次绑定账号，最多可领 {n} 钻石",
    "通过此链接安装并登录，69 版起自动领取奖励。"
  ],
  "zh-Hant": [
    "訪客遊玩",
    "首次綁定帳號，最多可領 {n} 鑽石",
    "透過此連結安裝並登入，69 版起自動領取獎勵。"
  ],
  "ja": [
    "ゲストで遊ぶ",
    "初回のアカウント連携で最大{n}ダイヤ獲得",
    "このリンクからインストールしてログインすると、バージョン69以降で特典を自動受取。"
  ],
  "ar": [
    "اللعب كضيف",
    "اربط حسابك لأول مرة واحصل على ما يصل إلى {n} ماسة",
    "ثبّت اللعبة عبر هذا الرابط وسجّل الدخول للحصول على المكافأة تلقائيًا بدءًا من الإصدار 69."
  ]
};
  const choice = i => (choiceText[document.documentElement.lang] || choiceText.en)[i];
  // Enable for release builds only once Meta approves public access.
  const facebookLive = false;
  const canFacebook = () => typeof window.NovaCloud?.loginFacebook === 'function' &&
    (facebookLive || window.NovaCloud.facebookTestBuild?.() === true);
  const guestButton = h('button','btn',choice(0));
  guestButton.type='submit'; guestButton.id='duck-guest';
  const fbButton = h('button','btn','Facebook');
  fbButton.type='submit'; fbButton.id='duck-facebook';
  nameForm.append(fbButton,guestButton);
  let selectedProvider;
  nameForm.addEventListener('submit', event => {
    selectedProvider = event.submitter === guestButton || navigator.onLine === false ? 'guest'
      : event.submitter === fbButton && canFacebook() ? 'facebook' : 'google';
  },true);
  function updateNameAction() {
    const guest = baseOwner === 'guest' && navigator.onLine !== false;
    guestButton.hidden = !guest;
    fbButton.hidden = !guest || !canFacebook();
    nameButton.textContent = guest ? duckText('เชื่อมด้วย Google') : duckText('ยืนยันชื่อฐาน');
    hint.hidden = false;
    const maxGift = Date.now() < Date.parse('2027-02-01T00:00:00+07:00') ? '3,027' : '1,000';
    hint.textContent = baseOwner === 'guest' ? '💎 ' + choice(1).replace('{n}',maxGift)
      : duckText('ใช้ชื่อนี้หรือแก้ไขได้');
  }
  updateNameAction();
  $('base-naming').addEventListener('toggle',updateNameAction);
  window.addEventListener('pageshow',updateNameAction);
  window.addEventListener('online',updateNameAction);
  window.addEventListener('offline',updateNameAction);
  function offerLink() {
    if (baseOwner !== 'guest' || !D.name || document.querySelector('.duck-link-offer')) return;
    const card = h('aside','duck-link-offer');
    addLinkButton(card);
    const dismiss = h('button','btn','✕'); dismiss.setAttribute('aria-label',duckText('ปิด'));
    dismiss.onclick = () => { D.linkOfferSeen = true; writeSave(); card.remove(); };
    card.append(dismiss); $('home-ui').append(card);
  }
  function linkLater() {
    offerLink();
    toast(duckText(D.name ? 'บันทึกชื่อแล้ว เชื่อม Google เมื่อพร้อม' : 'ลองอีกครั้ง'), true);
  }
  function startGoogleLink(button,provider='google') {
    if (googleLink || window.duckViewingPanel || paymentOpen) return;
    if (navigator.onLine === false || !window.DuckHost) {
      linkLater(); return;
    }
    if (!writeSave()) { offerLink(); toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    try { localStorage.setItem('duck.linkingGuest','1'); }
    catch (_) { offerLink(); toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    const attempt = googleLink = {started:false,provider};
    opener = button;
    try { DuckHost.openPlayerPanel('account'); }
    catch (_) { googleLink = null; localStorage.removeItem('duck.linkingGuest'); linkLater(); return; }
    // If the host ignored a request during startup, unlock retry without interrupting Google.
    setTimeout(() => {
      if (googleLink !== attempt || attempt.started) return;
      if (window.duckViewingPanel) { DuckHost.backToDucks(); return; }
      googleLink = null; localStorage.removeItem('duck.linkingGuest'); linkLater();
    }, 10000);
  }
  const googleEvents = {novaCloudEvent(event, message) {
    if (event === 'signed_in') DuckHost.backToDucks();
    else if (event === 'status' && message && message.message) {
      toast(message.message, true);
      DuckHost.backToDucks();
    }
  }};
  function addLinkButton(body) {
    const link = h('button','btn green',duckText('เชื่อมด้วย Google')); link.type = 'button';
    link.onclick = () => {
      startGoogleLink(link);
    };
    body.append(link);
    if (canFacebook()) {
      const fb = h('button','btn','Facebook'); fb.type='button';
      fb.onclick=()=>startGoogleLink(fb,'facebook');
      body.append(fb);
    }
  }
  function returnBudget() {
    if (D.duckPurchase || paymentOpen || navigator.onLine === false) { toast(duckText('รอให้รายการเดิมเสร็จแล้วลองอีกครั้ง')); return; }
    const before = D.duckBudget;
    if (!before || before.mode !== 'active') return;
    D.duckBudget = {...before, mode:'return'};
    if (!writeSave()) { D.duckBudget = before; toast(duckText('พื้นที่ไม่พอบันทึกรายการ')); return; }
    openWallet(); openPurchase();
  }
  function syncLater() {
    if (syncTimer || navigator.onLine === false) return;
    syncTimer = setTimeout(() => { syncTimer = null; openPurchase(); }, 5000);
  }
  // The caller debits D.res.coin and saves the action, its effects and this
  // cumulative spend together in the same base save, before deferred settlement.
  function useOnDevice(price) {
    const needed = Math.max(0,price - Math.max(0,baseCoins())) + Math.max(0,-baseCoins());
    if (needed) {
      D.duckBudget.spent += needed; D.res.coin = baseCoins() + needed;
      syncLater();
    }
    return true;
  }
  function localSpendable() {
    const p = D.duckPurchase;
    return Math.max(0, availableOnDevice() - (p && !p.applied ? p.price - p.amount : 0));
  }
  window.duckAvailable = function () {
    if (baseOwner === 'guest') return baseCoins();
    return accountBalance === null ? null : accountBalance + baseCoins() + reserveLeft();
  };
  window.duckRefreshTotal = function () {
    const amount = window.duckAvailable();
    const value = amount === null ? duckText('กระเป๋า') : amount.toLocaleString('en-US');
    const counter = walletButton.querySelector('b');
    const pending = (D.diamondNotices || []).reduce((sum,notice) => sum+notice.amount, diamondsInFlight);
    if (amount !== null && pending > 0) {
      const beforeArrival = Math.max(0,amount-pending).toLocaleString('en-US');
      counter.classList.add('arrival-counter');
      if (counter.dataset.arrivalCount !== beforeArrival) counter.dataset.arrivalCount = beforeArrival;
    } else if (counter.hasAttribute('data-arrival-count')) counter.removeAttribute('data-arrival-count');
    if (value === visibleTotal) return;
    visibleTotal = value;
    counter.textContent = value;
    walletButton.setAttribute('aria-label', duckText('กระเป๋าเพชร ') + value);
  };
  function restoreWalletLabel() {
    accountBalance = null;
    try {
      if (baseOwner !== 'guest' && baseOwner === walletOwner()) {
        const cached = JSON.parse(localStorage.getItem('duck.wallet.balance.' + baseOwner));
        if (Number.isSafeInteger(cached) && cached >= 0) confirmedBalance = accountBalance = cached;
      }
    } catch (_) {}
    window.duckRefreshTotal();
  }
  window.duckWalletConfirmed = function (owner, amount, announceIncrease) {
    if (owner !== baseOwner || owner !== walletOwner() || !Number.isSafeInteger(amount) || amount < 0) return;
    const increase = newWalletIncome(amount);
    storeBalance(amount);
    if (announceIncrease && increase > 0) window.duckAccountGain(increase);
  };
  function newWalletIncome(amount) {
    // An opening balance is never a prize. Spends and device-budget transfers reconcile separately.
    if (confirmedBalance === null || D.duckPurchase || D.duckBudget && D.duckBudget.mode !== 'active' ||
        sessionStorage.getItem('duck.justSignedIn') === baseOwner) return 0;
    return Math.max(0, amount - confirmedBalance);
  }
  function storeBalance(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return;
    confirmedBalance = accountBalance = amount;
    try { localStorage.setItem('duck.wallet.balance.' + baseOwner, JSON.stringify(amount)); } catch (_) {}
    window.duckRefreshTotal();
  }
  restoreWalletLabel();
  if (baseOwner === 'guest') {
    window.duckLinkNamedBase = () => {
      if (selectedProvider === 'guest') {
        D.linkOfferSeen = true; writeSave(); return;
      }
      startGoogleLink(gear,selectedProvider);
    };
    if (D.name && !D.linkOfferSeen) {
      if (D.tut === 'done') offerLink();
      else window.addEventListener('duck-tutorial-finished',offerLink,{once:true});
    }
  }
  const justLinked = baseOwner !== 'guest' && sessionStorage.getItem('duck.justSignedIn') === baseOwner;
  const noticeDeadline = Date.now() + 6000;
  window.duckAwaitingLink = () => !!googleLink ||
    (justLinked && !walletChecked && navigator.onLine !== false && Date.now() < noticeDeadline);
  // Earned and previously held DUCK are spent first. Only the unpaid part is debited
  // from the account. Client-provided rewards can never mint paid wallet currency.
  function openPurchase() {
    if (navigator.onLine === false || window.duckViewingPanel || document.hidden || googleLink || referral || raidAd) return;
    if (paymentOpen) { if (budgetRequest && D.duckPurchase) waitingPurchase = true; return; }
    const b = D.duckBudget;
    if (!D.duckPurchase && (!b || (b.mode === 'active' && b.spent === b.acked))) {
      if (baseOwner === 'guest' || walletChecked) return;
      if (walletOwner() !== baseOwner) return;
      linkRequest = 'duck-link-' + newId();
    }
    budgetRequest = null;
    if (!D.duckPurchase && !linkRequest) {
      if (!writeSave()) return;
      budgetRequest = {id:b.id,op:b.mode === 'active' ? 'sync' : b.mode,spent:b.spent,amount:b.amount,nonce:newId()};
    }
    paymentOpen = true;
    sentPurchase = null;
    // Also recover if Android was not ready to route callbacks after a restart.
    paymentTimer = setTimeout(() => {
      if (linkRequest) {
        retryDelay = Math.min(60000, retryDelay * 2);
        // Native can ignore an open request until its page-finished callback. Recover even if no panel opened.
        const expired = linkRequest;
        DuckHost.backToDucks();
        setTimeout(() => {
          if (linkRequest === expired) { linkRequest = null; paymentOpen = false; }
          scheduleLink();
        }, 300);
        return;
      }
      paymentOpen = false;
      const quiet = budgetRequest ? budgetRequest.op === 'sync' : D.duckPurchase && D.duckPurchase.applied;
      if (!quiet) toast(duckText('ยังติดต่อกระเป๋าไม่ได้ แตะ เพชร เพื่อลองอีกครั้ง'));
      else syncLater();
      DuckHost.backToDucks();
    }, 12000);
    DuckHost.openPlayerPanel('wallet');
  }
  // Called while the DUCK confirm card is up: finish an earlier background settlement now,
  // so the confirmed spend does not have to wait for it.
  window.duckPrepareSpend = function () {
    if (D.duckPurchase && D.duckPurchase.applied && navigator.onLine !== false) openPurchase();
  };
  window.duckFundAction = function (purpose, price, target) {
    const pending = D.duckPurchase;
    if (pending) {
      // Keep only the local contribution to the unfinished purchase reserved.
      // A different action can use newly earned coins without retrying the wallet.
      const sameTarget = purpose === pending.purpose && ((purpose === 'training' && target.gym === pending.target.gym && target.key === pending.target.key && target.id === pending.target.id && target.armyThrough === pending.target.armyThrough) ||
        (purpose === 'hero' && target.key === pending.target.key) ||
        (purpose === 'fill' && target.resource === pending.target.resource) ||
        (purpose === 'building' && target.gear === pending.target.gear && target.slot === pending.target.slot && target.id === pending.target.id && target.craft === pending.target.craft && target.map === pending.target.map && target.builderSlot === pending.target.builderSlot && target.x === pending.target.x && target.y === pending.target.y));
      if (!sameTarget && price <= localSpendable()) return useOnDevice(price);
      if (pending.applied) { toast(duckText('กำลังยืนยันรายการก่อนหน้า ลองอีกครั้งในอีกครู่')); openPurchase(); return false; }
      if (navigator.onLine === false) toast(duckText('มีรายการเดิมรออินเทอร์เน็ต เล่นฐานต่อได้'));
      else openPurchase();
      return false;
    }
    if (price <= availableOnDevice()) return useOnDevice(price);
    if (baseOwner === 'guest') return true;
    if (D.duckBudget && D.duckBudget.mode !== 'active') { openPurchase(); toast(duckText('วงเงินกำลังรอยืนยัน')); return false; }
    if (navigator.onLine === false) {
      toast(duckText('ในเครื่องมี ') + localSpendable().toLocaleString('en-US') + duckText(' เพชร · ต่อเน็ตเพื่อใช้ยอดจากบัญชี'));
      return false;
    }
    // The RPC compares this base owner to auth.uid(). Account reads here would
    // synchronously decrypt Android Keystore data on the input path.
    const id = newId(), fromAccount = price - availableOnDevice();
    if (accountBalance !== null && fromAccount <= accountBalance) {
      // Instant, Clash-style: the last confirmed balance covers it, so the action happens
      // now and the account is debited in the background with the same receipt ID.
      // The credited DUCK and the receipt are saved together; if the account declines,
      // the amount is owed back from DUCK earned later.
      const before = D.res.coin;
      D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:fromAccount, applied:true};
      const budgetBefore = D.duckBudget && {...D.duckBudget};
      useOnDevice(price - fromAccount);   // earned DUCK and any device allowance go first
      D.res.coin += fromAccount;
      if (!writeSave()) { delete D.duckPurchase; D.res.coin = before; if (budgetBefore) D.duckBudget = budgetBefore; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก เพชร')); return false; }
      accountBalance -= fromAccount; window.duckRefreshTotal();
      setTimeout(openPurchase, 0);
      return true;
    }
    toast(duckText('กำลังใช้ ') + price.toLocaleString('en-US') + duckText(' เพชร…'));
    D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:price-availableOnDevice()};
    if (!writeSave()) { delete D.duckPurchase; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก เพชร')); return false; }
    openPurchase();
    return false;
  };
  function newId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  function useFundedAction(p) {
    const target = p.target;
    if (p.purpose !== 'building' && target.until && coinsFor(target.until-now()) > p.price) return;
    if (p.purpose === 'fill' && fillCoins(target.resource) <= p.price && fillMissing(target.resource)) {
      fillWithCoins(target.resource);
    } else if (p.purpose === 'building' && target.builderSlot != null) {
      if (BUILDER_PRICES[target.builderSlot] === p.price) {
        var hasPlot = target.x !== undefined || target.y !== undefined;
        var barn = hireBuilder(target.builderSlot,hasPlot ? target : null);
        if (hasPlot && barn && placing && placing.k==='workshop' && placing.x===target.x && placing.y===target.y) {
          cancelPlace(); selectBuilding(barn);
        }
      }
    } else if (p.purpose === 'building' && target.gear != null) {
      if (buyPart(target.gear,target.slot,p.price)) workMenu(D.buildings.find(b=>b.k===target.gear));
    } else if (p.purpose === 'building' && target.map != null) {
      if (FIELDS[target.map] && p.price === FIELDS[target.map].gems) buyField(target.map);
    } else if (p.purpose === 'building') {
      const b = D.buildings.find(b => b.id === target.id);
      if (target.craft) { if (b && b.craft && b.craft.until === target.until && rushCraft(b, p.price) && sheetOpen()) armsMenu(b); }
      else if (b && b.up && b.up.until === target.until && b.up.until > now()) finishNow(b, p.price);
    } else if (p.purpose === 'training' && target.gym !== undefined) {
      const job = fitnessJob(target.key);
      if (job && job.gym === target.gym && job.rank === target.rank && job.until === target.until) finishFitnessNow(job);
    } else if (p.purpose === 'training' && Number.isSafeInteger(target.armyThrough)) {
      finishArmyTraining(target.armyThrough, p.price);
    } else if (p.purpose === 'training' && target.id != null) {
      const job = activeRecruit(target.key);
      if (job && job.id === target.id && job.until === target.until) finishTraining(job);
    } else if (p.purpose === 'hero' && D.heroRest && D.heroRest[target.key] === target.until && target.until > now()) {
      heroWake(target.key);
    }
  }
  function receivePayment(event, message) {
    const p = D.duckPurchase;
    if (!paymentOpen || !p || !message || message.request_id !== p.id || p.owner !== baseOwner) return;
    clearTimeout(paymentTimer);
    const result = message.data, receipt = result && result.duck_spend;
    if (event !== 'war' || !receipt || result.owner !== p.owner || receipt.id !== p.id ||
        receipt.purpose !== p.purpose || receipt.amount !== p.amount || typeof receipt.paid !== 'boolean' ||
        !Number.isSafeInteger(result.test_gems) || result.test_gems < 0) {
      if (p.applied) { syncLater(); DuckHost.backToDucks(); return; }
      toast(duckText('ข้อมูลยังมาไม่ครบ แตะ เพชร เพื่อลองอีกครั้ง'));
      DuckHost.backToDucks();
      return;
    }
    const before = D.res.coin;
    if (p.applied) { if (!receipt.paid) D.res.coin -= p.amount; }   // already credited and used; a decline is owed back
    else if (receipt.paid) D.res.coin = baseCoins() + p.amount;
    delete D.duckPurchase;
    // Persist the receipt and its value together BEFORE applying the local action. If
    // the app closes here the player still owns the full value and can spend it again.
    if (!writeSave()) {
      D.res.coin = before; D.duckPurchase = p;
      toast(duckText('พื้นที่บันทึกไม่พอ เคลียร์พื้นที่แล้วแตะ เพชร อีกครั้ง'));
      DuckHost.backToDucks();
      return;
    }
    storeBalance(result.test_gems);
    if (p.applied) {
      if (!receipt.paid) toast(duckText('เพชร ในบัญชีไม่พอ หัก ') + p.amount.toLocaleString('en-US') + duckText(' เพชร จากรายได้ถัดไป'));
      if (screen === 'home') hud();
      DuckHost.backToDucks();
      return;
    }
    if (!receipt.paid) toast(duckText('เพชรไม่พอ'));
    else if (screen === 'home') useFundedAction(p);
    else toast(duckText('ยอด เพชร พร้อมใช้เมื่อกลับฐาน'));
    if (screen === 'home') {
      hud();
      if (p.purpose === 'training' && $('sheet').classList.contains('open') && $('sheet').dataset.title === duckText('กองทัพเป็ด')) armyMenu();
      else if (selected && !moving) selectBuilding(selected,true);
    }
    DuckHost.backToDucks();
  }
  function receiveBudget(event, message) {
    const q = budgetRequest, b = D.duckBudget;
    if (!q || !b || !message || message.request_id !== q.nonce || q.id !== b.id) return;
    const data = message.data, reply = data && data.budget;
    if (event !== 'war' || !reply || reply.id !== b.id || data.owner !== baseOwner ||
        !Number.isSafeInteger(data.test_gems) || data.test_gems < 0) {
      if (q.op !== 'sync') toast(duckText('ยังติดต่อกระเป๋าไม่ได้ ลองอีกครั้งเมื่อมีเน็ต'));
      DuckHost.backToDucks(); return;
    }
    if (reply.denied === true && q.op === 'reserve') {
      delete D.duckBudget;
    } else {
      if (reply.amount !== b.amount || !Number.isSafeInteger(reply.spent) || reply.spent < q.spent ||
          reply.spent > b.amount || typeof reply.closed !== 'boolean') { DuckHost.backToDucks(); return; }
      const spent = Math.max(b.spent,reply.spent);
      if (reply.closed || reply.spent === b.amount) delete D.duckBudget;
      else D.duckBudget = {...b, mode:'active', spent, acked:reply.spent};
    }
    if (!writeSave()) { D.duckBudget = b; toast(duckText('พื้นที่บันทึกไม่พอ')); DuckHost.backToDucks(); return; }
    storeBalance(data.test_gems);
    if (q.op !== 'sync') toast(reply.denied ? duckText('เพชร ในบัญชีไม่พอ') : q.op === 'return' ? duckText('คืนยอดที่เหลือเข้าบัญชีแล้ว') : duckText('เพชร พร้อมใช้บนเครื่องแล้ว'));
    if ($('sheet').classList.contains('open') && $('sheet').dataset.title === duckText('กระเป๋าเพชร')) openWallet();
    if (D.duckBudget && D.duckBudget.spent > D.duckBudget.acked) syncLater();
    DuckHost.backToDucks();
  }
  let inviteClaim = null, inviteRetry, inviteAttempts = 0;
  function queueInvite(delay=700) {
    if (baseOwner === 'guest' || !walletChecked || typeof window.NovaCloud?.pendingDuckInvite !== 'function') return;
    clearTimeout(inviteRetry);
    inviteRetry=setTimeout(tryInvite,delay);
  }
  function tryInvite() {
    if (inviteClaim || navigator.onLine===false || document.hidden) return;
    if (window.duckViewingPanel || paymentOpen || googleLink || referral || raidAd || D.duckPurchase ||
        screen!=='home' || D.tut!=='done' || !D.name) { queueInvite(4000); return; }
    if (walletOwner()!==baseOwner) return;
    let code;
    try { code=NovaCloud.pendingDuckInvite(baseOwner); } catch (_) { return; }
    if (!code) return;
    if (code==='waiting') { if (++inviteAttempts<10) queueInvite(5000); return; }
    if (!/^[A-F0-9]{12}$/.test(code)) return;
    inviteClaim={id:'duck-install-'+newId(),code};
    paymentOpen=true; sentPurchase=null;
    paymentTimer=setTimeout(()=>finishInvite(false),15000);
    try { DuckHost.openPlayerPanel('account'); } catch (_) { finishInvite(false); }
  }
  function finishInvite(done) {
    if (!inviteClaim) return;
    clearTimeout(paymentTimer);
    inviteClaim=null;
    const last=sentPurchase;
    try { DuckHost.backToDucks(); } catch (_) {}
    setTimeout(()=>{if (paymentOpen && !linkRequest && !budgetRequest && !inviteClaim && sentPurchase===last) paymentOpen=false;},350);
    if (!done && ++inviteAttempts<12) queueInvite(Math.min(60000,3000*inviteAttempts));
  }
  function receiveInvite(event,msg) {
    if (!inviteClaim || msg?.request_id!==inviteClaim.id) return;
    const data=msg.data;
    if (event!=='war' || !data?.referral || data.owner!==baseOwner || walletOwner()!==baseOwner)
      return finishInvite(false);
    const state=data.referral.state;
    if (Number.isSafeInteger(data.test_gems)) {
      window.duckWalletConfirmed(baseOwner,data.test_gems,false);
      if (state==='credited') window.duckAccountGain(2000);
    }
    finishInvite(['credited','already','self','cycle','invalid','closed'].includes(state));
  }
  window.addEventListener('online',()=>{inviteAttempts=0;queueInvite();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) queueInvite();});
  const paymentWindow = {novaCloudEvent:(event,msg) => inviteClaim ? receiveInvite(event,msg) : linkRequest ? receiveLink(event,msg) : budgetRequest ? receiveBudget(event,msg) : receivePayment(event,msg)};
  function receiveLink(event,msg) {
    if (!paymentOpen || !linkRequest || !msg || msg.request_id !== linkRequest) return;
    clearTimeout(paymentTimer);
    const data = msg.data;
    if (event === 'war' && data && data.owner === baseOwner && walletOwner() === baseOwner &&
        data.duck_linked === true && Number.isSafeInteger(data.test_gems) && data.test_gems >= 0) {
      const income = data.granted ? 1000 + (data.new_year_gift || 0) : newWalletIncome(data.test_gems);
      if (justLinked && data.granted && income > 0) {
        const local = (D.diamondNotices || []).reduce((sum,item) => sum + item.amount,0);
        D.diamondNotices = [{amount:local + income,linkGift:income}];
      } else duckGain(income);
      storeBalance(data.test_gems);
      walletChecked = true;
      queueInvite();
      D.linkBonusConfirmed = true;
      D.newYearGiftChecked = typeof data.new_year_received === 'boolean';
      delete D.newYearGiftPending;
      writeSave();
      if (!income && sessionStorage.getItem('duck.justSignedIn') === baseOwner)
        toast(duckText('เข้าสู่บัญชีเดิมแล้ว') + ' · ' + data.test_gems.toLocaleString() + duckText(' เพชร'));
      sessionStorage.removeItem('duck.justSignedIn');
      if (screen === 'home') hud();
      if (sheetIs(duckText('กระเป๋าเพชร'))) openWallet();
    } else retryDelay = Math.min(60000, retryDelay * 2);
    DuckHost.backToDucks();
  }
  function sendPayment() {
    if (inviteClaim) {
      if (sentPurchase===inviteClaim.id) return;
      sentPurchase=inviteClaim.id;
      try {
        NovaCloud.warRequest('test_claim',JSON.stringify({duck_referral:true,owner:baseOwner,code:inviteClaim.code}),inviteClaim.id);
      } catch (_) { finishInvite(false); }
      return;
    }
    if (linkRequest) {
      if (sentPurchase === linkRequest) return;
      sentPurchase = linkRequest;
      NovaCloud.warRequest('test_claim',JSON.stringify({duck_link:true,owner:baseOwner}),linkRequest);
      return;
    }
    if (budgetRequest) {
      const q = budgetRequest;
      if (sentPurchase === q.nonce) return;
      sentPurchase = q.nonce;
      NovaCloud.warRequest('test_claim',JSON.stringify({duck_budget:true,owner:baseOwner,id:q.id,
        op:q.op,amount:q.amount,spent:q.spent}),q.nonce);
      return;
    }
    const p = D.duckPurchase;
    if (!p || p.owner !== baseOwner) { DuckHost.backToDucks(); return; }
    if (sentPurchase === p.id) return;
    sentPurchase = p.id;
    NovaCloud.warRequest('test_claim',JSON.stringify({duck_spend:true,owner:p.owner,request_id:p.id,
      purpose:p.purpose,amount:p.amount}),p.id);
  }
  const layer = document.getElementById('duck-service-layer');
  const wait = document.getElementById('duck-service-wait');
  const status = wait.querySelector('[role="status"]');
  const gear = document.getElementById('btn-sound');
  const labels = {account:duckText('บัญชี'), wallet:duckText('กระเป๋าเพชร'), shop:duckText('ร้านค้า'), checkin:duckText('เช็กอิน')};
  let panel = null;
  wait.querySelector('button').onclick = () => DuckHost.backToDucks();
  // Use the native account panel's authenticated callback channel, as the wallet does.
  let referral = false, referralId = '', referralTimer;
  const inviteLabel = duckText('ชวนเพื่อน');
  const offer = duckText('ผู้แนะนำรับ 5,000 เพชร เพื่อนรับ 2,000 เพชร เมื่อใช้รหัสครั้งแรก');
  const inviteOrigin = 'https://nova-striker-updates.vercel.app/invite/';
  const referralPanel = document.getElementById('duck-referral');
  const inviteButton = document.getElementById('duck-invite-shortcut');
  inviteButton.onclick = () => {
    if (paymentOpen || window.duckViewingPanel) return;
    if (navigator.onLine === false) { toast(duckText('ยังติดต่อกระเป๋าไม่ได้ ลองอีกครั้งเมื่อมีเน็ต')); return; }
    opener = inviteButton;
    if (baseOwner === 'guest' || walletOwner() !== baseOwner) {
      openSheet(inviteLabel, body => {
        body.append(h('p','',offer));
        const signIn = h('button','btn green',duckText('เข้าสู่บัญชีเพื่อรับโบนัส'));
        signIn.onclick = () => openService(signIn,'account'); body.append(signIn);
      });
      return;
    }
    referral = true;
    DuckHost.openPlayerPanel('account');
  };
  function showReferral(data) {
    referralPanel.replaceChildren();
    function add(tag, text, cls) {
      const el = document.createElement(tag); el.className = cls || ''; el.textContent = text;
      referralPanel.append(el); return el;
    }
    function button(label, fn) {
      const el = add('button',label,'btn'); el.type='button'; el.onclick=fn; return el;
    }
    add('h2',inviteLabel);
    button('✕',() => DuckHost.backToDucks()).classList.add('invite-close');
    if (data && data.state === 'closed') { add('p',duckText('โปรแนะนำเพื่อนสิ้นสุดแล้ว')); return; }
    add('p',offer);
    const expiresAt = Date.parse('2027-03-02T00:00:00+07:00');
    const date = new Intl.DateTimeFormat(document.documentElement.lang,
      {dateStyle:'long',timeZone:'Asia/Bangkok'}).format(expiresAt - 1);
    const deadline = duckText('สิ้นสุด') + ' ' + date + ' (GMT+7)';
    add('small',deadline);
    const status=add('p','','invite-status'); status.setAttribute('role','status');
    if (!data) {
      status.textContent='…';
      button(duckText('ลองอีกครั้ง'),()=>referralRequest());
      return;
    }
    add('p',duckText('รหัสของฉัน')+' · '+data.code,'invite-code');
    const url = inviteOrigin + document.documentElement.lang + '/' + data.code;
    const pitch = duckText('กองทัพเป็ดบุกฐานแมว สร้างฐาน ฝึกเป็ด แล้วออกไปบุก');
    const headline = duckText('รีบมาเล่น Duck Clans! รับ 2,000 เพชร ก่อนหมดโปร');
    const instruction = choice(2);
    const download = duckText('ดาวน์โหลดบน Google Play');
    const invitation = [headline, instruction, deadline, pitch, download].join('\n');
    const preview = add('div','','invite-preview');
    const art = document.createElement('img');
    art.src='assets/welcome.webp'; art.alt='Duck Clans';
    const caption = document.createElement('div');
    const name = document.createElement('strong'); name.textContent=headline;
    const line = document.createElement('span'); line.textContent=instruction;
    caption.append(name,line); preview.append(art,caption);
    const shareButton = button(duckText('แชร์ให้เพื่อน'), async () => {
      if (Date.now() >= expiresAt) { showReferral({state:'closed'}); return; }
      if (window.NovaCloud && typeof NovaCloud.shareDuckInvite === 'function') {
        NovaCloud.shareDuckInvite(invitation,url,'more');
        return;
      }
      if (typeof navigator.share !== 'function') {
        status.textContent = duckText('กรุณาอัปเดต Duck Clans ใน Google Play เพื่อแชร์จากเกม');
        status.scrollIntoView({block:'nearest'});
        return;
      }
      shareButton.disabled = true;
      try {
        await navigator.share({title:headline,text:invitation,url});
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = duckText('เปิดเมนูแชร์ไม่ได้ ลองแตะแชร์อีกครั้ง');
      } finally { shareButton.disabled = false; }
    });
    shareButton.classList.add('green','invite-share');
    add('p',duckText('ชวนสำเร็จ')+' · '+data.count);
    if (data.redeemed) { status.textContent=duckText('รับโบนัสแนะนำเพื่อนแล้ว')+duckText(' · 2,000 เพชร'); return; }
    if (data.state==='self'||data.state==='cycle') status.textContent=duckText('ใช้รหัสตัวเองหรือแนะนำวนกลับไม่ได้');
    if (data.state==='invalid') status.textContent=duckText('ไม่พบรหัสนี้');
    const input=add('input',''); input.placeholder=duckText('กรอกรหัสเพื่อน'); input.setAttribute('aria-label',input.placeholder);
    input.dir='ltr'; input.maxLength=16; input.autocomplete='off'; input.spellcheck=false;
    button(duckText('ใช้รหัสเพื่อน'),()=> {
      const entered=input.value.trim().toUpperCase();
      if (!/^[A-F0-9]{12}$/.test(entered)) { status.textContent=duckText('ไม่พบรหัสนี้'); input.focus(); return; }
      referralRequest(entered);
    });
  }
  function referralRequest(code) {
    if (!referral || referralId) return;
    const id='duck-ref-'+newId();
    referralId=id;
    const status=referralPanel.querySelector('.invite-status');
    if (status) status.textContent='…';
    function failure() {
      if (referralId!==id) return;
      referralId=''; showReferral(null);
      referralPanel.querySelector('.invite-status').textContent=duckText('ลองอีกครั้ง');
    }
    referralTimer=setTimeout(failure,12000);
    try { NovaCloud.warRequest(code?'test_claim':'test_status',JSON.stringify({duck_referral:true,owner:baseOwner,code}),id); }
    catch (_) { clearTimeout(referralTimer); failure(); }
  }
  const referralWindow={novaCloudEvent(event,message) {
    if (!referral || !message || !referralId || message.request_id!==referralId) return;
    clearTimeout(referralTimer); referralId='';
    const data=message.data;
    if (event!=='war' || !data || data.owner!==baseOwner || !data.referral) {
      showReferral(null); referralPanel.querySelector('.invite-status').textContent=duckText('ลองอีกครั้ง'); return;
    }
    if (Number.isSafeInteger(data.test_gems)) window.duckWalletConfirmed(data.owner,data.test_gems,data.referral.state !== 'credited');
    if (data.referral.state === 'credited') window.duckAccountGain(2000);
    showReferral(data.referral);
  }};

  let languageReload = false;
  window.duckReloadLanguage = function () {
    languageReload = true;
    // Returning true from duckClosePanel asks native 53 to load the base URL itself.
    // A browser preview has no native host. Keep that path usable too.
    const native = window.DuckHost && typeof DuckHost.openPlayerPanel === 'function';
    setTimeout(() => location.reload(), native ? 1800 : 100);
    const retry = document.getElementById('language-load-retry');
    setTimeout(() => { retry.hidden=false; retry.onclick=()=>location.reload(); },5000);
    if (native) DuckHost.openPlayerPanel('account');
  };
  // Route the user's tap to the verified native ad without loading the account iframe.
  let raidAd=null;
  window.duckPlayRaidVideo=function(ticket,done) {
    if (raidAd || !window.DuckHost || typeof window.NovaAds?.rewardVerified!=='function') return done('unavailable');
    raidAd={ticket,done,status:'interrupted'};
    try { DuckHost.openPlayerPanel('checkin'); } catch (_) { raidAd=null; done('unavailable'); }
  };
  const raidAdEvents={
    novaRewardStatus(status) {
      if(!raidAd) return;
      if(status==='loading' && NovaAds.cancelRewardLoad254) NovaAds.cancelRewardLoad254(raidAd.ticket);
      raidAd.status=status==='closed'?'closed':'unavailable';
      DuckHost.backToDucks();
    },
    novaRewardEarned(id) {
      if(!raidAd) return;
      // The signed AdMob callback settles the bonus even if the app exits here.
      NovaAds.acknowledgeReward(id);
      raidAd.status='earned'; DuckHost.backToDucks();
    }
  };
  window.duckBeginPanel = function (entry) {
    if (googleLink) {
      window.duckViewingPanel = true; closeSheet(); layer.hidden = false; wait.hidden = false;
      status.textContent = googleLink.provider==='facebook' ? 'Facebook' : duckText('เชื่อมด้วย Google'); return;
    }
    if (raidAd) { window.duckViewingPanel=true; return; }
    if (languageReload) { DuckHost.backToDucks(); return; }
    if (referral) {
      window.duckViewingPanel=true; closeSheet(); layer.hidden=false; wait.hidden=true;
      referralPanel.hidden=false; showReferral(null); return;
    }
    if (paymentOpen) { sendPayment(); return; }
    window.duckViewingPanel = true;
    closeSheet();
    layer.hidden = false;
    wait.hidden = false;
    status.textContent = duckText('กำลังเปิด') + labels[entry] + '…';
    wait.querySelector('button').focus();
  };
  window.duckPanelProgress = function (message) {
    const percent = message.match(/\d+%/);
    if (percent) status.textContent = duckText('กำลังเตรียมเมนู ') + percent[0];
  };
  window.duckPanelError = function () {
    if (panel) panel.remove();
    panel = null;
    wait.hidden = false;
    status.textContent = duckText('เปิดเมนูไม่สำเร็จ กรุณากลับฐานแล้วลองอีกครั้ง');
  };
  window.duckPanelWindow = () => googleLink ? googleEvents : raidAd ? raidAdEvents : referral ? referralWindow : paymentOpen ? paymentWindow : panel && panel.contentWindow;
  window.duckLoadPanel = function (entry, generation) {
    if (googleLink) {
      DuckHost.panelLoaded(generation,true);
      if (!googleLink.started) {
        googleLink.started = true;
        try { if (googleLink.provider==='facebook') NovaCloud.loginFacebook(); else NovaCloud.login(); } catch (_) { DuckHost.backToDucks(); }
      }
      return;
    }
    if (raidAd) {
      if(!raidAd.started) {
        raidAd.started=true;
        try { NovaAds.rewardVerified('cf65bf96-642f-4bf1-b5c5-92e2bf80370f',raidAd.ticket); }
        catch (_) { raidAdEvents.novaRewardStatus('unavailable'); }
      }
      return;
    }
    if (languageReload) return;
    if (referral) { DuckHost.panelLoaded(generation,true); referralRequest(); return; }
    if (paymentOpen) { sendPayment(); return; }
    if (panel) panel.remove();
    const frame = document.createElement('iframe');
    panel = frame;
    frame.title = labels[entry];
    frame.style.visibility = 'hidden';
    const fail = () => { if (panel === frame) DuckHost.panelLoaded(generation, false); };
    frame.onerror = fail;
    frame.onload = function () {
      if (panel !== frame) return;
      const service = frame.contentWindow;
      if (!service.novaPatchReady || service.novaPatchError) return fail();
      const script = service.document.createElement('script');
      script.src = 'duck/services.js';
      script.onerror = fail;
      script.onload = function () {
        if (panel !== frame) return;
        try { service.duckOpenService(entry); } catch (error) { fail(); return; }
        wait.hidden = true;
        frame.style.visibility = 'visible';
        frame.focus();
        DuckHost.panelLoaded(generation, true);
      };
      service.document.body.append(script);
    };
    frame.src = '../index.html';
    layer.append(frame);
  };
  window.duckClosePanel = function () {
    if (raidAd) {
      const ad=raidAd; raidAd=null; window.duckViewingPanel=false;
      ad.done(ad.status); restoreGameAds(); return false;
    }
    if (languageReload) return true;
    if (referral) {
      clearTimeout(referralTimer); referral=false; referralId='';
      referralPanel.hidden=true; referralPanel.replaceChildren();
    }
    const wasLink = !!googleLink;
    googleLink = null;
    if (inviteClaim) { inviteClaim=null; queueInvite(6000); }
    const wasPayment = paymentOpen;
    budgetRequest = null; linkRequest = null;
    clearTimeout(paymentTimer);
    paymentOpen = false;
    if (panel) panel.remove();
    panel = null;
    layer.hidden = true;
    window.duckViewingPanel = false;
    // A wallet payment cannot change the signed-in account; skip the synchronous Keystore read.
    if (!wasPayment) {
      const owner = walletOwner() || 'guest';
      if (owner !== baseOwner) {
        // Do not consume a guest notice while Android reloads the linked save.
        window.duckViewingPanel = true;
        if (owner !== 'guest') sessionStorage.setItem('duck.justSignedIn', owner);
        return true;
      }
    }
    if (baseOwner === 'guest') localStorage.removeItem('duck.linkingGuest');
    if (wasLink && baseOwner === 'guest') offerLink();
    restoreGameAds();
    window.duckRefreshTotal();
    if (!wasPayment) (opener && opener.isConnected ? opener : gear).focus();
    if (queuedService) {
      const next = queuedService; queuedService = null;
      opener = next.button; DuckHost.openPlayerPanel(next.entry);
    }
    if (waitingPurchase) { waitingPurchase = false; setTimeout(openPurchase,0); }
    else if (!wasPayment && (D.duckPurchase || D.duckBudget && (D.duckBudget.mode !== 'active' || D.duckBudget.spent > D.duckBudget.acked))) syncLater();
    scheduleLink();
    return false;
  };
  // Reuse the saved receipt ID if the previous session ended before its reply.
  if (document.readyState === 'complete') setTimeout(openPurchase, 350);
  else window.addEventListener('load', () => setTimeout(openPurchase, 350), {once:true});
  window.addEventListener('online', openPurchase);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { openPurchase(); restoreGameAds(); }
  });
  restoreGameAds();
})();
