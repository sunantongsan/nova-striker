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
  function openService(button, entry, rewards) {
    if (window.duckViewingPanel) return;
    if (navigator.onLine === false && (entry === 'shop' || entry === 'checkin')) {
      toast(entry === 'shop' ? duckText('ต่ออินเทอร์เน็ตเพื่อเปิดร้านค้า') : duckText('ต่ออินเทอร์เน็ตเพื่อเช็กอิน')); return;
    }
    if (entry === 'wallet' && !rewards) { openWallet(); return; }
    if (paymentOpen) { queuedService = {button, entry}; return; }
    if (entry === 'wallet' && navigator.onLine !== false && D.duckPurchase) { openPurchase(); return; }
    opener = button;
    writeSave();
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
    body.prepend(group);
  };

  const walletButton = document.getElementById('duck-wallet-shortcut');
  const baseOwner = SAVE_KEY.slice('duckwar.save.v1.'.length);
  let accountBalance = null;
  let visibleTotal;
  let paymentOpen = false;
  let paymentTimer;
  let sentPurchase;
  let budgetRequest;
  let waitingPurchase = false;
  let syncTimer;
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
    openSheet(duckText('กระเป๋า DUCK'), body => {
      const total = window.duckAvailable(), b = D.duckBudget;
      if (total !== null) body.appendChild(h('p','', duckText('ยอดรวมล่าสุด ') + total.toLocaleString('en-US') + ' DUCK'));
      body.appendChild(h('b','', duckText('ใช้ในฐานออฟไลน์ได้ ') + localSpendable().toLocaleString('en-US') + ' DUCK'));
      function button(text, click) {
        const el = h('button','btn',text); el.type = 'button'; el.onclick = click; body.appendChild(el); return el;
      }
      if (baseOwner !== 'guest') {
        if (b && b.mode === 'active') {
          body.appendChild(h('p','note',duckText('วงเงินที่เหลือบนเครื่องนี้ ') + reserveLeft().toLocaleString('en-US') + ' DUCK'));
          if (navigator.onLine !== false) button(duckText('คืนวงเงินที่เหลือเข้าบัญชี'), () => changeBudget('return'));
        } else if (b || D.duckPurchase) {
          body.appendChild(h('p','note',duckText('มีรายการรอยืนยันเมื่อกลับมาออนไลน์')));
          if (navigator.onLine !== false) button(duckText('ตรวจรายการเดิม'),openPurchase);
        } else if (navigator.onLine !== false) {
          body.appendChild(h('p','note',duckText('วงเงินนี้ผูกกับเซฟบนเครื่อง ใช้ได้ทันทีแม้ปิดเน็ต กรุณาคืนยอดที่เหลือก่อนล้างข้อมูลหรือย้ายเครื่อง')));
          const label = h('label','',duckText('จำนวน DUCK '));
          const amount = document.createElement('input');
          amount.type = 'number'; amount.inputMode = 'numeric'; amount.min = '1'; amount.max = '10000'; amount.step = '1';
          amount.value = String(accountBalance > 0 ? Math.min(1000,accountBalance) : 1000);
          label.appendChild(amount); body.appendChild(label);
          button(duckText('กันไว้ใช้บนเครื่อง'), () => {
            const n = amount.valueAsNumber;
            if (!Number.isSafeInteger(n) || n < 1 || n > 10000) { toast(duckText('เลือกจำนวน 1–10,000 DUCK')); return; }
            changeBudget('reserve', n);
          });
        }
      }
      if (navigator.onLine !== false) {
        const link = button(duckText('กระเป๋าบัญชีและรางวัลการบุก'), () => openService(link,'wallet',true));
      }
    });
  }
  function changeBudget(mode, amount) {
    if (D.duckPurchase || paymentOpen || navigator.onLine === false) { toast(duckText('รอให้รายการเดิมเสร็จแล้วลองอีกครั้ง')); return; }
    const before = D.duckBudget;
    if (mode === 'reserve' && before || mode === 'return' && (!before || before.mode !== 'active')) return;
    D.duckBudget = mode === 'reserve' ? {id:newId(),mode,amount,spent:0,acked:0} : {...before, mode};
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
    if (value === visibleTotal) return;
    visibleTotal = value;
    walletButton.querySelector('b').textContent = value;
    walletButton.setAttribute('aria-label', duckText('กระเป๋า DUCK ') + value);
  };
  function restoreWalletLabel() {
    accountBalance = null;
    try {
      if (baseOwner !== 'guest' && baseOwner === walletOwner()) {
        const cached = JSON.parse(localStorage.getItem('duck.wallet.balance.' + baseOwner));
        const saved = cached === null && JSON.parse(localStorage.getItem('novaRTS1'));
        const value = cached !== null ? cached : saved && saved.onlineCrystal && saved.onlineCrystal.owner === baseOwner ? saved.gems : null;
        if (Number.isSafeInteger(value) && value >= 0) accountBalance = value;
      }
    } catch (_) {}
    window.duckRefreshTotal();
  }
  window.duckWalletConfirmed = function (owner, amount) {
    if (owner !== baseOwner || owner !== walletOwner()) return;
    storeBalance(amount);
  };
  function storeBalance(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return;
    accountBalance = amount;
    try { localStorage.setItem('duck.wallet.balance.' + baseOwner, JSON.stringify(amount)); } catch (_) {}
    window.duckRefreshTotal();
  }
  restoreWalletLabel();

  // Earned and previously held DUCK are spent first. Only the unpaid part is debited
  // from the account. Client-provided rewards can never mint paid wallet currency.
  function openPurchase() {
    if (navigator.onLine === false || window.duckViewingPanel || document.hidden) return;
    if (paymentOpen) { if (budgetRequest && D.duckPurchase) waitingPurchase = true; return; }
    const b = D.duckBudget;
    if (!D.duckPurchase && (!b || (b.mode === 'active' && b.spent === b.acked))) return;
    budgetRequest = null;
    if (!D.duckPurchase) {
      if (!writeSave()) return;
      budgetRequest = {id:b.id,op:b.mode === 'active' ? 'sync' : b.mode,spent:b.spent,amount:b.amount,nonce:newId()};
    }
    paymentOpen = true;
    sentPurchase = null;
    // Also recover if Android was not ready to route callbacks after a restart.
    paymentTimer = setTimeout(() => {
      paymentOpen = false;
      const quiet = budgetRequest ? budgetRequest.op === 'sync' : D.duckPurchase && D.duckPurchase.applied;
      if (!quiet) toast(duckText('ยังติดต่อกระเป๋าไม่ได้ แตะ DUCK เพื่อลองอีกครั้ง'));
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
      const sameTarget = purpose === pending.purpose && (purpose === 'training' ||
        (purpose === 'hero' && target.key === pending.target.key) ||
        (purpose === 'fill' && target.resource === pending.target.resource) ||
        (purpose === 'building' && target.id === pending.target.id));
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
      toast(duckText('ในเครื่องมี ') + localSpendable().toLocaleString('en-US') + duckText(' DUCK · ต่อเน็ตเพื่อใช้ยอดจากบัญชี'));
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
      if (!writeSave()) { delete D.duckPurchase; D.res.coin = before; if (budgetBefore) D.duckBudget = budgetBefore; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก DUCK')); return false; }
      accountBalance -= fromAccount; window.duckRefreshTotal();
      setTimeout(openPurchase, 0);
      return true;
    }
    toast(duckText('กำลังใช้ ') + price.toLocaleString('en-US') + ' DUCK…');
    D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:price-availableOnDevice()};
    if (!writeSave()) { delete D.duckPurchase; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก DUCK')); return false; }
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
    if (target.until && coinsFor(target.until-now()) > p.price) return;
    if (p.purpose === 'fill' && fillCoins(target.resource) <= p.price && fillMissing(target.resource)) {
      fillWithCoins(target.resource);
    } else if (p.purpose === 'building') {
      const b = D.buildings.find(b => b.id === target.id);
      if (b && b.up && b.up.until === target.until && b.up.until > now()) finishNow(b);
    } else if (p.purpose === 'training' && D.queue.length &&
        D.queue[D.queue.length-1].until === target.until && target.until > now()) {
      finishTraining();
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
      toast(duckText('ข้อมูลยังมาไม่ครบ แตะ DUCK เพื่อลองอีกครั้ง'));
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
      toast(duckText('พื้นที่บันทึกไม่พอ เคลียร์พื้นที่แล้วแตะ DUCK อีกครั้ง'));
      DuckHost.backToDucks();
      return;
    }
    storeBalance(result.test_gems);
    if (p.applied) {
      if (!receipt.paid) toast(duckText('DUCK ในบัญชีไม่พอ หัก ') + p.amount.toLocaleString('en-US') + duckText(' DUCK จากรายได้ถัดไป'));
      if (screen === 'home') hud();
      DuckHost.backToDucks();
      return;
    }
    if (!receipt.paid) toast(duckText('DUCK ไม่พอ'));
    else if (screen === 'home') useFundedAction(p);
    else toast(duckText('ยอด DUCK พร้อมใช้เมื่อกลับฐาน'));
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
    if (q.op !== 'sync') toast(reply.denied ? duckText('DUCK ในบัญชีไม่พอ') : q.op === 'return' ? duckText('คืนยอดที่เหลือเข้าบัญชีแล้ว') : duckText('DUCK พร้อมใช้บนเครื่องแล้ว'));
    if ($('sheet').classList.contains('open') && $('sheet').dataset.title === duckText('กระเป๋า DUCK')) openWallet();
    if (D.duckBudget && D.duckBudget.spent > D.duckBudget.acked) syncLater();
    DuckHost.backToDucks();
  }
  const paymentWindow = {novaCloudEvent:(event,msg) => budgetRequest ? receiveBudget(event,msg) : receivePayment(event,msg)};
  function sendPayment() {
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
  const labels = {account:duckText('บัญชี'), wallet:duckText('กระเป๋า DUCK'), shop:duckText('ร้านค้า'), checkin:duckText('เช็กอิน')};
  let panel = null;
  wait.querySelector('button').onclick = () => DuckHost.backToDucks();
  // Use the native account panel's authenticated callback channel, as the wallet does.
  let referral = false, referralId = '', referralTimer;
  const inviteLabel = duckText('ชวนเพื่อน');
  const offer = duckText('ผู้แนะนำรับ 5,000 DUCK เพื่อนรับ 2,000 DUCK เมื่อใช้รหัสครั้งแรก');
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
    add('small',duckText('สิ้นสุด')+' · '+new Intl.DateTimeFormat(document.documentElement.lang,
      {dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date('2027-03-01T12:00:00+07:00')));
    const status=add('p','','invite-status'); status.setAttribute('role','status');
    if (!data) {
      status.textContent='…';
      button(duckText('ลองอีกครั้ง'),()=>referralRequest());
      return;
    }
    add('p',duckText('รหัสของฉัน')+' · '+data.code,'invite-code');
    const url = inviteOrigin + document.documentElement.lang + '/' + data.code;
    const pitch = duckText('กองทัพเป็ดบุกฐานแมว สร้างฐาน ฝึกเป็ด แล้วออกไปบุก');
    const redeem = duckText('ใส่รหัสในเมนูชวนเพื่อน รับ 2,000 DUCK เมื่อใช้ครั้งแรก');
    const download = duckText('ดาวน์โหลดบน Google Play');
    const invitation = ['Duck War · ' + pitch, redeem, data.code, download].join('\n');
    const preview = add('div','','invite-preview');
    const art = document.createElement('img');
    art.src='assets/victory-flock.webp'; art.alt='';
    const caption = document.createElement('div');
    const name = document.createElement('strong'); name.textContent='Duck War';
    const line = document.createElement('span'); line.textContent=pitch;
    caption.append(name,line); preview.append(art,caption);
    const group = add('div','','invite-channels');
    const channels = {facebook:'Facebook',line:'LINE',whatsapp:'WhatsApp',x:'X',telegram:'Telegram'};
    const allText = invitation + '\n' + url;
    async function copyInvite(channel) {
      let copied=false;
      try { await navigator.clipboard.writeText(allText); copied=true; } catch (_) {
        let field=referralPanel.querySelector('textarea');
        if (!field) { field=add('textarea',''); field.readOnly=true; field.value=allText; field.setAttribute('aria-label',duckText('แชร์คำเชิญ')); }
        field.focus(); field.select();
        try { copied=document.execCommand('copy'); } catch (_) {}
        if(copied) field.remove();
      }
      status.textContent = (copied ? duckText('คัดลอกคำเชิญแล้ว') : duckText('แตะข้อความค้างไว้เพื่อคัดลอก')) +
        (channels[channel] ? ' · '+channels[channel]+' · '+duckText('เปิดแอปแล้ววางคำเชิญ') : '');
      status.scrollIntoView({block:'nearest'});
    }
    async function share(channel) {
      if (channel === 'copy') return copyInvite(channel);
      const text=channel==='x' ? 'Duck War · '+pitch+' · '+data.code : invitation;
      if (window.NovaCloud && typeof NovaCloud.shareDuckInvite==='function') {
        NovaCloud.shareDuckInvite(text,url,channel); return;
      }
      if (!window.DuckHost && channels[channel]) {
        const encoded=encodeURIComponent(url), message=encodeURIComponent(allText);
        const targets={facebook:'https://www.facebook.com/sharer/sharer.php?u='+encoded,
          line:'https://line.me/R/share?text='+message,whatsapp:'https://api.whatsapp.com/send?text='+message,
          x:'https://twitter.com/intent/tweet?url='+encoded+'&text='+encodeURIComponent(text),
          telegram:'https://t.me/share/url?url='+encoded+'&text='+encodeURIComponent(text)};
        window.open(targets[channel],'_blank','noopener,noreferrer'); return;
      }
      if (navigator.share) {
        try { await navigator.share({title:'Duck War',text:text,url:url}); return; }
        catch (e) { if(e.name==='AbortError') return; }
      }
      await copyInvite(channel);
    }
    Object.entries(channels).concat([['more',duckText('แชร์คำเชิญ')],['copy',duckText('คัดลอกคำเชิญ')]]).forEach(([id,label])=>{
      const el=button(label,()=>share(id)); el.dataset.channel=id; group.append(el);
    });
    add('p',duckText('ชวนสำเร็จ')+' · '+data.count);
    if (data.redeemed) { status.textContent=duckText('รับโบนัสแนะนำเพื่อนแล้ว')+' · 2,000 DUCK'; return; }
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
    if (Number.isSafeInteger(data.test_gems)) window.duckWalletConfirmed(data.owner,data.test_gems);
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
  window.duckBeginPanel = function (entry) {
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
  window.duckPanelWindow = () => referral ? referralWindow : paymentOpen ? paymentWindow : panel && panel.contentWindow;
  window.duckLoadPanel = function (entry, generation) {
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
    if (languageReload) return true;
    if (referral) {
      clearTimeout(referralTimer); referral=false; referralId='';
      referralPanel.hidden=true; referralPanel.replaceChildren();
    }
    const wasPayment = paymentOpen;
    budgetRequest = null;
    clearTimeout(paymentTimer);
    paymentOpen = false;
    if (panel) panel.remove();
    panel = null;
    layer.hidden = true;
    window.duckViewingPanel = false;
    // A wallet payment cannot change the signed-in account; skip the synchronous Keystore read.
    if (!wasPayment && SAVE_KEY !== 'duckwar.save.v1.' + (JSON.parse(NovaCloud.accountInfo()).id || 'guest')) return true;
    bannerVisible = null;
    syncHomeBanner();
    window.duckRefreshTotal();
    if (!wasPayment) (opener && opener.isConnected ? opener : gear).focus();
    if (queuedService) {
      const next = queuedService; queuedService = null;
      opener = next.button; DuckHost.openPlayerPanel(next.entry);
    }
    if (waitingPurchase) { waitingPurchase = false; setTimeout(openPurchase,0); }
    else if (!wasPayment && (D.duckPurchase || D.duckBudget && (D.duckBudget.mode !== 'active' || D.duckBudget.spent > D.duckBudget.acked))) syncLater();
    return false;
  };
  // Reuse the saved receipt ID if the previous session ended before its reply.
  window.addEventListener('load', () => { if (D.duckPurchase || D.duckBudget) setTimeout(openPurchase, 700); });
  window.addEventListener('online', openPurchase);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && (D.duckPurchase || D.duckBudget)) openPurchase();
    bannerVisible = null;
    syncHomeBanner();
  });
  bannerVisible = null;
  syncHomeBanner();
})();
