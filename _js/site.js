/* AquariumLife - script fără jQuery. Fiecare bloc e izolat, ca o eroare să nu oprească restul. */
(function () {
	'use strict';

	function safe(fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } }

	var file = location.pathname.split('/').pop().replace(/\.html?$/, '') || 'index';
	var navName = document.body.getAttribute('data-nav') || file;

	// 1. Marchează pagina curentă în meniu și în documentații; deschide secțiunea potrivită
	safe(function () {
		function stem(a) { return (a.getAttribute('href') || '').replace(/\.html?$/, ''); }
		var i, links = document.querySelectorAll('.main-nav a');
		for (i = 0; i < links.length; i++) {
			// pagina-listă: "page" (nu e clicabil); pagina de detaliu a secțiunii: "true" (luminat, dar clicabil)
			if (stem(links[i]) === navName) links[i].setAttribute('aria-current', navName === file ? 'page' : 'true');
		}
		links = document.querySelectorAll('.footer-nav a');   // ca în original: pagina curentă dispare din meniul din subsol
		for (i = 0; i < links.length; i++) {
			if (stem(links[i]) === navName && navName === file) links[i].parentNode.hidden = true;
		}
		links = document.querySelectorAll('.side-block a');
		for (i = 0; i < links.length; i++) {
			if (stem(links[i]) === file) {
				links[i].setAttribute('aria-current', 'page');
				var d = links[i].closest('details');
				if (d) { d.open = true; d.classList.add('has-current'); }   // categoria paginii curente rămâne albastră și când e închisă
			}
		}
	});

	// 1b. Linkul paginii curente nu mai face nimic (fără reîncărcare inutilă), ca în original.
	//     Logo-ul din antet duce la prima pagină, dar pe prima pagină nu face nimic.
	safe(function () {
		if (file === 'index') {
			var lg = document.querySelector('.logo');
			if (lg) lg.setAttribute('aria-current', 'page');
		}
		var cur = document.querySelectorAll('.main-nav a[aria-current="page"], .side-block a[aria-current="page"], .logo[aria-current="page"]');
		for (var i = 0; i < cur.length; i++) {
			cur[i].addEventListener('click', function (e) { e.preventDefault(); });
		}
	});

	// 1c. Acordeon exclusiv în documentații, ca în original: la deschiderea unei categorii se închid celelalte,
	//     iar lista nouă apare cu fade de 750 ms. Închiderea e instantanee. Fără salt de scroll.
	safe(function () {
		var groups = document.querySelectorAll('.side-block details');
		if (!groups.length) return;
		var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		function fadeIn(el) {
			if (reduce) return;
			el.style.transition = 'none';
			el.style.opacity = '0';
			void el.offsetHeight;                       // forțează recalcularea, ca tranziția să pornească de la 0
			el.style.transition = 'opacity 750ms';
			el.style.opacity = '1';
			setTimeout(function () { el.style.transition = ''; el.style.opacity = ''; }, 800);
		}
		Array.prototype.forEach.call(groups, function (d) {
			var sum = d.querySelector('summary');
			if (!sum) return;
			sum.addEventListener('click', function (e) {
				e.preventDefault();                        // controlăm noi deschiderea (și de la tastatură: Enter / Space)
				if (d.open) { d.open = false; return; }
				Array.prototype.forEach.call(groups, function (o) { if (o !== d) o.open = false; });
				d.open = true;
				var list = d.querySelector('ul');
				if (list) fadeIn(list);
			});
		});
	});

	// 2. Meniu pe telefon
	safe(function () {
		var btn = document.querySelector('.nav-toggle');
		var list = document.getElementById('nav-list');
		if (!btn || !list) return;
		btn.addEventListener('click', function () {
			var open = list.classList.toggle('open');
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
	});

	// 3. Imagine header aleatorie (1-12) + efect de apă (canvas, fără biblioteci)
	safe(function () {
		var img = document.getElementById('header-image');
		if (!img) return;
		var host = img.parentNode;
		var started = false;
		var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

		function startRipple() {
			if (started || reduced || !img.naturalWidth) return;
			var W = img.naturalWidth, H = img.naturalHeight;
			var cv = document.createElement('canvas');
			cv.width = W; cv.height = H; cv.className = 'header-fx';
			var ctx = cv.getContext('2d');
			var src, dst;
			try {
				ctx.drawImage(img, 0, 0, W, H);
				src = ctx.getImageData(0, 0, W, H);      // eșuează dacă imaginea e "tainted" (ex. fișier local)
			} catch (e) { return; }                        // rămâne imaginea statică
			started = true;
			dst = ctx.createImageData(W, H);
			var s32 = new Uint32Array(src.data.buffer), d32 = new Uint32Array(dst.data.buffer);
			var size = W * H, b1 = new Int16Array(size), b2 = new Int16Array(size);
			var frames = 0, running = false;
			img.insertAdjacentElement('afterend', cv);     // după <img>, înaintea logo-ului

			function drop(x, y, r, s) {
				x = x | 0; y = y | 0;
				for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) {
					if (i * i + j * j > r * r) continue;
					var px = x + i, py = y + j;
					if (px > 0 && px < W - 1 && py > 0 && py < H - 1) b1[py * W + px] += s;
				}
				frames = 260;
				if (!running) { running = true; requestAnimationFrame(loop); }
			}
			function loop() {
				if (document.hidden) { requestAnimationFrame(loop); return; }
				var i, x, y, v, t;
				for (i = W; i < size - W; i++) {
					v = ((b1[i - 1] + b1[i + 1] + b1[i - W] + b1[i + W]) >> 1) - b2[i];
					b2[i] = v - (v >> 5);
				}
				t = b1; b1 = b2; b2 = t;
				for (y = 1; y < H - 1; y++) {
					for (x = 1; x < W - 1; x++) {
						i = y * W + x;
						var sx = x + ((b1[i - 1] - b1[i + 1]) >> 3);
						var sy = y + ((b1[i - W] - b1[i + W]) >> 3);
						sx = sx < 0 ? 0 : sx >= W ? W - 1 : sx;
						sy = sy < 0 ? 0 : sy >= H ? H - 1 : sy;
						d32[i] = s32[sy * W + sx];
					}
				}
				ctx.putImageData(dst, 0, 0);
				if (--frames > 0) requestAnimationFrame(loop);
				else { running = false; ctx.putImageData(src, 0, 0); b1.fill(0); b2.fill(0); }
			}
			function toLocal(e) {
				var r = cv.getBoundingClientRect();
				return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
			}
			var last = 0;
			host.addEventListener('pointermove', function (e) {
				var n = Date.now(); if (n - last < 30) return; last = n;
				var p = toLocal(e); drop(p.x, p.y, 2, 120);
			});
			host.addEventListener('pointerdown', function (e) {
				var p = toLocal(e); drop(p.x, p.y, 5, 420);
			});
			setInterval(function () {                       // picătură automată la 3 secunde
				if (document.hidden) return;
				drop(20 + Math.random() * (W - 40), 20 + Math.random() * (H - 40), 4, 320);
			}, 3000);
			drop(W / 2, H / 2, 4, 320);
		}

		var n = 1 + Math.floor(Math.random() * 12);
		var url = '_images/header/' + n + '.jpg';
		img.addEventListener('load', startRipple);
		if (img.getAttribute('src') === url && img.complete) startRipple();
		else img.src = url;
	});

	// 4. Imagine sidebar (pești 1-15, nevertebrate 16-30, plante 31-45, altfel 1-45)
	safe(function () {
		var img = document.getElementById('sidebar-image');
		if (!img) return;
		var from = 1, to = 45, prefix = file.slice(0, 2);
		if (file === 'pesti' || prefix === '04') { from = 1; to = 15; }
		else if (file === 'nevertebrate' || prefix === '05') { from = 16; to = 30; }
		else if (file === 'plante' || prefix === '06') { from = 31; to = 45; }
		var last = [];
		function pick() {
			var n, tries = 0;
			do { n = from + Math.floor(Math.random() * (to - from + 1)); tries++; }
			while (last.indexOf(n) !== -1 && tries < 20);
			last.push(n); if (last.length > 3) last.shift();
			return n;
		}
		img.src = '_images/sidebar/' + pick() + '.jpg';
		setInterval(function () {
			var next = pick();
			img.classList.add('fade');
			setTimeout(function () {
				img.src = '_images/sidebar/' + next + '.jpg';
				img.classList.remove('fade');
			}, 800);
		}, 10000);
	});

	// 5. Anul din subsol
	safe(function () {
		var y = document.getElementById('year');
		if (y) y.textContent = new Date().getFullYear();
	});

	// 6. Lightbox: copie fidelă a pluginului jQuery lightBox 0.5, fără jQuery.
	//    Folosește aceleași imagini ca originalul (_images/lightbox/*.gif).
	safe(function () {
		var groups = document.querySelectorAll('.galerie_produs, .galerie_documentatii');
		if (!groups.length) return;
		var IMG = '_images/lightbox/', B = 10, built = false;
		var overlay, lb, imgBox, im, nav, prevA, nextA, loading, dataBox, caption, number;
		var items = [], idx = 0, timer = null, isOpen = false;

		function build() {
			if (built) return; built = true;
			var w = document.createElement('div');
			w.innerHTML =
				'<div id="jquery-overlay"></div>' +
				'<div id="jquery-lightbox"><div id="lightbox-container-image-box"><div id="lightbox-container-image">' +
				'<img id="lightbox-image" alt=""><div id="lightbox-nav"><a href="#" id="lightbox-nav-btnPrev" aria-label="Imaginea anterioară"></a>' +
				'<a href="#" id="lightbox-nav-btnNext" aria-label="Imaginea următoare"></a></div>' +
				'<div id="lightbox-loading"><a href="#" id="lightbox-loading-link"><img src="' + IMG + 'lightbox-ico-loading.gif" alt=""></a></div>' +
				'</div></div><div id="lightbox-container-image-data-box"><div id="lightbox-container-image-data">' +
				'<div id="lightbox-image-details"><span id="lightbox-image-details-caption"></span>' +
				'<span id="lightbox-image-details-currentNumber"></span></div>' +
				'<div id="lightbox-secNav"><a href="#" id="lightbox-secNav-btnClose" aria-label="Închide"><img src="' + IMG + 'lightbox-btn-close.gif" alt="Închide"></a></div>' +
				'</div></div></div>';
			overlay = w.children[0]; lb = w.children[1];
			document.body.appendChild(overlay); document.body.appendChild(lb);
			imgBox = document.getElementById('lightbox-container-image-box');
			im = document.getElementById('lightbox-image');
			nav = document.getElementById('lightbox-nav');
			prevA = document.getElementById('lightbox-nav-btnPrev');
			nextA = document.getElementById('lightbox-nav-btnNext');
			loading = document.getElementById('lightbox-loading');
			dataBox = document.getElementById('lightbox-container-image-data-box');
			caption = document.getElementById('lightbox-image-details-caption');
			number = document.getElementById('lightbox-image-details-currentNumber');

			function bind(a, dir) {
				a.addEventListener('mouseenter', function () {
					var ok = dir < 0 ? idx > 0 : idx < items.length - 1;
					a.style.background = ok ? 'url(' + IMG + (dir < 0 ? 'lightbox-btn-prev.gif) left' : 'lightbox-btn-next.gif) right') + ' 15% no-repeat' : '';
					a.style.cursor = ok ? 'pointer' : 'default';
				});
				a.addEventListener('mouseleave', function () { a.style.background = ''; });
				a.addEventListener('click', function (e) {
					e.preventDefault(); e.stopPropagation();
					go(idx + dir);
				});
			}
			bind(prevA, -1); bind(nextA, 1);
			function closeIt(e) { if (e) e.preventDefault(); close(); }
			overlay.addEventListener('click', closeIt);
			lb.addEventListener('click', closeIt);               // ca în original: click oriunde în afara săgeților închide
			document.getElementById('lightbox-loading-link').addEventListener('click', closeIt);
			window.addEventListener('resize', sizeOverlay);
			document.addEventListener('keydown', function (e) {
				if (!isOpen) return;
				var k = e.key;
				if (k === 'Escape' || k === 'x' || k === 'X' || k === 'c' || k === 'C') { e.preventDefault(); close(); }
				else if (k === 'ArrowLeft' || k === 'p' || k === 'P') { e.preventDefault(); go(idx - 1); }
				else if (k === 'ArrowRight' || k === 'n' || k === 'N') { e.preventDefault(); go(idx + 1); }
			});
		}

		function sizeOverlay() {
			if (!overlay) return;
			var d = document.documentElement;
			overlay.style.width = d.clientWidth + 'px';
			overlay.style.height = Math.max(d.scrollHeight, window.innerHeight) + 'px';
		}

		function open(list, i) {
			build();
			items = list; idx = i; isOpen = true;
			sizeOverlay();
			overlay.style.display = 'block';
			void overlay.offsetWidth;
			overlay.style.opacity = '0.8';
			lb.style.top = (window.pageYOffset + window.innerHeight / 10) + 'px';
			lb.style.display = 'block';
			imgBox.style.width = '250px'; imgBox.style.height = '250px';
			load();
		}

		function close() {
			if (!isOpen) return;
			isOpen = false;
			clearTimeout(timer);
			lb.style.display = 'none';
			overlay.style.opacity = '0';
			setTimeout(function () { if (!isOpen) overlay.style.display = 'none'; }, 400);
		}

		function go(n) {
			if (n < 0 || n >= items.length) return;
			idx = n; load();
		}

		function load() {
			var cur = idx;
			clearTimeout(timer);
			loading.style.display = 'block';
			im.style.opacity = '0'; im.style.visibility = 'hidden';
			dataBox.style.display = 'none'; nav.style.display = 'none';
			var pre = new Image();
			pre.onload = function () {
				if (cur !== idx || !isOpen) return;
				var w = pre.naturalWidth, h = pre.naturalHeight;
				var maxW = document.documentElement.clientWidth - 2 * B - 40;
				var maxH = window.innerHeight * 0.9 - 2 * B - 70;
				var k = Math.min(1, maxW / w, maxH / h);
				w = Math.round(w * k); h = Math.round(h * k);
				im.src = pre.src; im.width = w; im.height = h;
				imgBox.style.width = (w + 2 * B) + 'px'; imgBox.style.height = (h + 2 * B) + 'px';
				dataBox.style.width = w + 'px';
				timer = setTimeout(function () { show(w, h); }, 420);
			};
			pre.onerror = function () { if (cur === idx) loading.style.display = 'none'; };
			pre.src = items[cur].href;
		}

		function show(w, h) {
			loading.style.display = 'none';
			im.style.visibility = 'visible';
			void im.offsetWidth;
			im.style.opacity = '1';
			var t = items[idx].getAttribute('title') || '';
			caption.textContent = t; caption.style.display = t ? 'block' : 'none';
			number.textContent = 'Imaginea ' + (idx + 1) + ' din ' + items.length;
			dataBox.style.display = 'block';
			nav.style.display = 'block';
			prevA.style.height = nextA.style.height = (h + 2 * B) + 'px';
			[idx - 1, idx + 1].forEach(function (n) { if (items[n]) (new Image()).src = items[n].href; });   // preîncărcare vecine
		}

		Array.prototype.forEach.call(groups, function (g) {
			var as = g.querySelectorAll('a[href]');
			Array.prototype.forEach.call(as, function (a, i) {
				a.addEventListener('click', function (e) {
					e.preventDefault();
					open(Array.prototype.slice.call(as), i);
				});
			});
		});
	});

	// 6b. Buton "sus" (ui.totop): apare după 200px de derulare, ca în original
	safe(function () {
		var a = document.createElement('a');
		a.href = '#'; a.id = 'toTop'; a.setAttribute('aria-label', 'Sus'); a.textContent = 'To Top';
		a.insertAdjacentHTML('afterbegin', '<span id="toTopHover"></span>');
		document.body.appendChild(a);
		var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
		function onScroll() { a.classList.toggle('show', (window.pageYOffset || document.documentElement.scrollTop) > 200); }
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		a.addEventListener('click', function (e) {
			e.preventDefault();
			var from = window.pageYOffset, t0 = null, D = 1200;
			if (reduce || !from) { window.scrollTo(0, 0); return; }
			(function step(t) {
				if (t0 === null) t0 = t;
				var p = Math.min(1, (t - t0) / D), k = 1 - Math.pow(1 - p, 4);   // easeOutQuart
				window.scrollTo(0, from * (1 - k));
				if (p < 1) requestAnimationFrame(step);
			})(performance.now());
		});
	});

	// 7. Formular de contact: validări ca în original + contor caractere/cuvinte la mesaj
	safe(function () {
		var form = document.getElementById('formMail');
		if (!form) return;
		var status = document.getElementById('form-status');
		var box = document.getElementById('contact_content');
		var ok = document.getElementById('email_confirm_content');
		var MAX = 400, WARN = 50;

		function $(id) { return document.getElementById(id); }
		function done() {
			if (box) box.style.display = 'none';
			if (ok) { ok.style.display = 'block'; ok.scrollIntoView(); }
		}
		if (/[?&]sent=1/.test(location.search)) done();

		// reguli: [min caractere, validare suplimentară -> cod eroare]
		function validateEmail(v) { return /^[\w.+-]+@([\w-]+\.)+[A-Za-z]{2,}$/.test(v); }
		var rules = {
			name:    { min: 3,  extra: null },
			email:   { min: 6,  extra: function (v) { return validateEmail(v) ? '' : 'inv'; } },
			phone:   { min: 10, extra: null },
			message: { min: 10, extra: null }
		};

		function show(id, kind) {            // kind: '' (valid) | 'need' | 'min' | 'inv'
			var f = $(id), kinds = ['need', 'min', 'inv'];
			kinds.forEach(function (k) { var e = $(id + '_' + k + '_err'); if (e) e.hidden = (k !== kind); });
			f.classList.toggle('is-invalid', kind !== '');
			f.classList.toggle('is-valid', kind === '' && f.value !== '');
			f.setAttribute('aria-invalid', kind !== '' ? 'true' : 'false');
		}
		function check(id, live) {            // live = în timp ce se scrie: nu modificăm textul (altfel nu se pot scrie spații)
			var f = $(id), r = rules[id];
			if (!live) f.value = f.value.trim();
			var v = f.value.trim(), kind = '';
			if (v === '') kind = 'need';
			else if (v.length < r.min) kind = 'min';
			else if (r.extra) kind = r.extra(v);
			show(id, kind);
			return kind === '';
		}

		Object.keys(rules).forEach(function (id) {
			var f = $(id);
			f.addEventListener('blur', function () { check(id); });
			f.addEventListener('input', function () { if (f.classList.contains('is-invalid')) check(id, true); });
		});

		// email: fără spații (nu pot exista într-o adresă)
		$('email').addEventListener('input', function () {
			var c = this.value.replace(/\s/g, '');
			if (c !== this.value) this.value = c;
		});

		// telefon: doar cifre
		$('phone').addEventListener('input', function () {
			var c = this.value.replace(/[^0-9]/g, '');
			if (c !== this.value) this.value = c;
		});

		// contor mesaj: caractere/maxim | cuvinte
		var msg = $('message'), counter = $('message_counter');
		function updateCounter() {
			if (msg.value.length > MAX) msg.value = msg.value.slice(0, MAX);
			var words = (msg.value.match(/\S+/g) || []).length;
			counter.textContent = msg.value.length + '/' + MAX + ' | ' + words + ' ' + (words === 1 ? 'cuvânt' : 'cuvinte') + '.';
			counter.classList.toggle('warn', MAX - msg.value.length <= WARN);
		}
		msg.addEventListener('input', updateCounter);
		updateCounter();

		// Enter într-un câmp nu trimite formularul: trece la câmpul următor (în mesaj rămâne rând nou)
		var order = ['name', 'email', 'phone', 'message'];
		order.forEach(function (id, i) {
			if (id === 'message') return;
			$(id).addEventListener('keydown', function (e) {
				if (e.key !== 'Enter') return;
				e.preventDefault();
				$(order[i + 1]).focus();
			});
		});

		// reset
		function resetForm() {
			HTMLFormElement.prototype.reset.call(form);   // form.reset ar fi umbrit de butonul cu id="reset"
			Object.keys(rules).forEach(function (id) {
				show(id, '');
				$(id).classList.remove('is-valid', 'is-invalid');
				$(id).removeAttribute('aria-invalid');
			});
			updateCounter();
			if (status) { status.className = 'form-status'; status.textContent = ''; }
		}
		$('reset').addEventListener('click', resetForm);

		// trimitere
		form.addEventListener('submit', function (e) {
			var firstBad = null;
			Object.keys(rules).forEach(function (id) { if (!check(id) && !firstBad) firstBad = $(id); });
			if (firstBad) {
				e.preventDefault();
				if (status) {
					status.className = 'form-status err';
					status.textContent = 'Pentru a vă putea răspunde la mesaj, vă rugăm să completați corect toate câmpurile!';
				}
				firstBad.focus();
				return;
			}
			// Trimitere prin Web3Forms (răspuns JSON). Fără fetch/FormData: POST clasic către action.
			if (!window.fetch || !window.FormData) return;
			e.preventDefault();
			var btn = $('trimite');
			btn.disabled = true;
			if (status) { status.className = 'form-status'; status.textContent = 'Se trimite...'; }
			// IP-ul și locația aproximativă a vizitatorului, cerute unui serviciu gratuit (ipwho.is); dacă nu răspunde în 3 s, se trimite fără ele.
			function getGeo() {
				return new Promise(function (resolve) {
					var finished = false;
					function fin(v) { if (!finished) { finished = true; resolve(v); } }
					setTimeout(function () { fin(null); }, 3000);
					try {
						fetch('https://ipwho.is/').then(function (r) { return r.json(); })
							.then(function (j) { fin(j && j.success !== false && j.ip ? j : null); }, function () { fin(null); });
					} catch (err) { fin(null); }
				});
			}
			getGeo().then(function (g) {
				var fd = new FormData(form);
				if (g) {
					fd.set('IP', g.ip);
					var loc = [g.city, g.region, g.country].filter(Boolean).join(', ');
					if (loc) fd.set('Locatie', loc);
				}
				return fetch(form.action, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } });
			}).then(function (r) { return r.json(); }).then(function (j) {
				if (j && (j.success || j.ok)) { resetForm(); done(); }
				else throw new Error((j && j.message) || 'Eroare');
			}).catch(function () {
				if (status) {
					status.className = 'form-status err';
					status.textContent = 'Mesajul nu a putut fi trimis. Vă rugăm să ne sunați sau să încercați din nou.';
				}
				btn.disabled = false;
			});
		});
	});
})();
