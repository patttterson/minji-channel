export default defineContentScript({
  matches: ['https://ch.tetr.io/*'],
  runAt: 'document_start',
  // world: 'MAIN',
  async main() {
    const me = (await mePlayer.getValue()).toLowerCase();
    const addMe = () => {
        const players = document.querySelector('#header_sub a.sub_item[href="/lb/league"]');
        const meEl = document.createElement("a");
        meEl.classList.add("sub_item");

        if (me && location.pathname.toLowerCase() === `/u/${me}`) {
            players?.classList.remove("active");
            meEl.classList.add("active");
        }

        meEl.textContent = "ME";
        if (me) {
            meEl.href = `/u/${encodeURIComponent(me)}`;
        } else {
            meEl.setAttribute('aria-disabled', 'true');
            meEl.title = "Set your player in the MINJI CHANNEL popup";

            meEl.style.cursor = "not-allowed";
            meEl.style.opacity = "0.4";
            meEl.style.borderBottomColor = "transparent";
            meEl.style.color = "#A3D391";
        }

        players?.after(meEl);
    };

    if (document.querySelector('#header_sub #sub_search')) return addMe();
    const obs = new MutationObserver(() => {
        if (document.querySelector('#header_sub #sub_search')) {
            addMe();
            obs.disconnect();
        }
    });

    obs.observe(document, { childList: true, subtree: true });
  },
});
