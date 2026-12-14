import './style.css'

export default defineContentScript({
  matches: ['https://ch.tetr.io/*'],
  runAt: 'document_end',
  // world: 'MAIN',
  async main(ctx) {
    const m = location.pathname.match(/\/u\/([^/]+)/);
    if (m && m[1]) {
      const res = await api(`/users/${m[1]}`);
      if (!res?.success) return;
      const { _id: id, username: name } = res.data;

      const list = await favorites.getValue();
      if (list.some(f => f.id === id && f.name !== name)) {
        await favorites.setValue(list.map(f => f.id === id ? { id, name } : f));
      }

      const star = document.createElement('div');
      star.className = "crumb_right";
      star.style.cursor = "pointer";
      star.style.marginRight = "0.5em";
      star.style.userSelect = "none";

      const glyph = document.createElement("span");
      glyph.style.fontSize = "1.3em";
      glyph.style.verticalAlign = "-5%";
      star.append(glyph);

      const STAR_PATH = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z";

      const render = (l: typeof list) => {
        const fav = l.some(f => f.id === id);
        star.innerHTML = `<svg viewBox="0 0 24 24" style="height:1em;vertical-align:-10%;margin-top:-1em" fill="${fav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${STAR_PATH}"/></svg>`
      };
      render(list);
      favorites.watch(l => render(l));
      window.addEventListener("pageshow", async e => { if (e.persisted) render(await favorites.getValue()); });

      star.onclick = async () => {
        if (ctx.isInvalid) return location.reload();
        const cur = await favorites.getValue();
        const next = cur.some(f => f.id === id) ? cur.filter(f => f.id !== id) : [...cur, { id, name }];
        await favorites.setValue(next);
        render(next);
      };

      const crumbs = document.getElementById("breadcrumbs");
      if (crumbs) {
        const place = () => { if (crumbs.childElementCount && !crumbs.contains(star)) crumbs.append(star); }
        place();
        new MutationObserver(place).observe(crumbs, { childList: true });
      }
    }

    const twitch = document.querySelector('#twitchlive_holder');
    if (!twitch) return;

    const card = document.createElement("div");
    card.className = "card";
    card.id = "favorites_holder";
    card.innerHTML = "<h1>FAVORITES</h1>";
    const list = document.createElement("div");

    const add = document.createElement("input");
    add.id = "favorites_add";
    add.placeholder = "+ add user";
    add.autocomplete = "off";
    add.onkeydown = async (e) => {
      if (e.key === "Escape") { add.value = ""; add.blur(); return; }
      if (e.key !== "Enter" || !add.value.trim()) return;
      if (ctx.isInvalid) return location.reload();
      const r = await api(`/users/${encodeURIComponent(add.value.trim().toLowerCase())}`);
      if (!r?.success) { add.classList.add("error"); return; }
      const cur = await favorites.getValue();
      if (!cur.some(f => f.id === r.data._id)) await favorites.setValue([...cur, { id: r.data._id, name: r.data.username }]);
      add.value = "";
    };
    add.oninput = () => add.classList.remove("error");

    const modes = document.createElement("span");
    modes.id = "favorites_modes";
    const cardsBtn = document.createElement("a");
    cardsBtn.textContent = "CARDS";
    const listBtn = document.createElement("a");
    listBtn.textContent = "LIST";
    modes.append(cardsBtn, " · ", listBtn);
    const setCompact = async (v: boolean) => {
      if (ctx.isInvalid) return location.reload();
      await favoritesCompact.setValue(v);
      draw();
    };
    cardsBtn.onclick = () => setCompact(false);
    listBtn.onclick = () => setCompact(true);

    card.querySelector("h1")!.append(modes, add);
    list.innerHTML = "<p>LOADING...</p>";
    card.append(list);
    twitch.before(card);

    const renderList = async () => {
      const favs = await favorites.getValue();
      if (!favs.length) {
        rows = [];
        list.innerHTML = "<p>Star a player on their profile, or add one above.</p>";
        draw();
        return;
      }

      rows = await Promise.all(favs.map(async f => {
        const [u, l] = await Promise.all([
          api(`/users/${f.id}`),
          api(`/users/${f.id}/summaries/league`),
        ]);
        return { ...f, u: u?.success ? u.data : null, tr: l?.success ? l.data.tr : -1, rank: l?.success ? l.data.rank : "z" };
      }));
      rows.sort((a, b) => b.tr - a.tr);
      draw();
    };

    type Row = { id: string; name: string; u: any; tr: number; rank: string };
    let rows: Row[] = [];

    const draw = async () => {
      const compact = await favoritesCompact.getValue();
      cardsBtn.classList.toggle("active", !compact);
      listBtn.classList.toggle("active", compact);
      if (!rows.length) return;
      list.replaceChildren(...rows.map<HTMLElement>(compact ? compactRow : cardRow));
    };

    const rankValue = (f: Row) => {
      const h1 = document.createElement("h1");
      const unit = document.createElement("span");
      if (f.tr >= 0) {
        const icon = document.createElement("img");
        icon.src = `https://tetr.io/res/league-ranks/${f.rank}.png`;
        unit.textContent = "TR";
        h1.append(icon, `${Math.round(f.tr).toLocaleString()} `, unit);
      } else {
        unit.textContent = "UNRANKED";
        h1.append(unit);
      }
      return h1;
    };

    const compactRow = (f: Row) => {
      const name = f.u?.username ?? f.name;
      const row = document.createElement("div");
      row.className = "keyvalue favorites_compact";
      const label = document.createElement("p");
      const link = document.createElement("a");
      link.href = `/u/${name}`;
      link.className = "user link";
      link.dataset.username = name;
      link.textContent = name.toUpperCase();
      label.append(link);
      row.append(label, document.createElement("div"), rankValue(f));
      return row;
    };

    const cardRow = (f: Row) => {
        const u = f.u;
        const name = u?.username ?? f.name;
        const row = document.createElement("a");
        row.className = "user-tooltip";
        row.href = `/u/${name}`;

        if (u && (u.supporter || ['sysop', 'admin', 'mod', 'halfmod'].includes(u.role)) && u.banner_revision) {
          const banner = document.createElement("img");
          banner.className = "tooltip-banner ns";
          banner.src = `https://tetr.io/user-content/banners/${u._id}.jpg?rv=${u.banner_revision}`;
          row.append(banner);
        }

        const avatar = document.createElement("img");
        avatar.className = "avatar";
        avatar.src = u?.avatar_revision
          ? `https://tetr.io/user-content/avatars/${u._id}.jpg?rv=${u.avatar_revision}`
          : `https://tetr.io/res/${u?.role === "banned" ? "avatar-banned" : "avatar"}.png`;

        const h2 = document.createElement("h2");
        h2.textContent = name.toUpperCase();
        if (u?.supporter) {
          const tag = document.createElement("img");
          tag.src = "https://tetr.io/res/supporter-tag.png";
          h2.append(tag);
        }
        if (u?.country) {
          const flag = document.createElement("img");
          flag.className = "flag";
          flag.src = `https://tetr.io/res/flags/${u.country.toLowerCase()}.svg`;
          h2.append(flag);
        }

        row.append(avatar, h2, rankValue(f));
        return row;
    };
    if (document.readyState !== "complete") await new Promise(r => window.addEventListener("load", r, { once: true }));
    renderList();
    favorites.watch(() => renderList());
    window.addEventListener("pageshow", e => { if (e.persisted) renderList(); });
  },
});
