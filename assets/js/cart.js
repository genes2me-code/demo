(() => {
  const storageKey = "choroo-demo-cart-v1";
  const cartTriggers = [...document.querySelectorAll('[data-node-type="demo-cart-open-link"]')];

  if (!cartTriggers.length) {
    return;
  }

  let items = [];
  let storageMessage = "";
  let previousFocus = null;
  let previousBodyOverflow = "";

  try {
    const storedItems = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(storedItems)) {
      items = storedItems.filter((item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        Number.isFinite(item.price) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0,
      );
    }
  } catch {
    storageMessage = "The saved demo cart could not be read. Changes will be kept for this tab only.";
  }

  const drawer = document.createElement("div");
  drawer.className = "demo-cart-overlay";
  drawer.hidden = true;
  drawer.innerHTML = `
    <section class="demo-cart-panel" role="dialog" aria-modal="true" aria-labelledby="demo-cart-title">
      <header class="demo-cart-header">
        <h2 id="demo-cart-title">Your Cart <span class="demo-cart-item-count"></span></h2>
        <button class="demo-cart-close" type="button" aria-label="Close cart">&times;</button>
      </header>
      <p class="demo-cart-notice">Local demo cart only. Checkout and payments require Shopify.</p>
      <p class="demo-cart-storage" role="status"></p>
      <p class="demo-cart-feedback" role="alert"></p>
      <div class="demo-cart-items"></div>
      <p class="demo-cart-empty">Your cart is empty.</p>
      <footer class="demo-cart-footer">
        <div class="demo-cart-subtotal"><span>Subtotal</span><strong></strong></div>
        <button class="demo-cart-checkout" type="button" disabled>Checkout unavailable</button>
      </footer>
    </section>
  `;
  document.body.append(drawer);

  const panel = drawer.querySelector(".demo-cart-panel");
  const closeButton = drawer.querySelector(".demo-cart-close");
  const itemCount = drawer.querySelector(".demo-cart-item-count");
  const itemList = drawer.querySelector(".demo-cart-items");
  const emptyMessage = drawer.querySelector(".demo-cart-empty");
  const subtotal = drawer.querySelector(".demo-cart-subtotal strong");
  const storageStatus = drawer.querySelector(".demo-cart-storage");
  const feedback = drawer.querySelector(".demo-cart-feedback");
  const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  storageStatus.textContent = storageMessage;

  function saveItems() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
      storageStatus.textContent = "";
    } catch {
      storageStatus.textContent = "Browser storage is unavailable; cart changes last only for this tab.";
    }
  }

  function renderItems() {
    const quantity = items.reduce((total, item) => total + item.quantity, 0);
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    for (const trigger of cartTriggers) {
      const count = trigger.querySelector(".cart-number");
      if (count) {
        count.textContent = String(quantity);
      }
      trigger.setAttribute("aria-label", `Open cart, ${quantity} ${quantity === 1 ? "item" : "items"}`);
    }
    itemCount.textContent = quantity ? `(${quantity})` : "";
    subtotal.textContent = currency.format(total);
    emptyMessage.hidden = items.length > 0;
    itemList.replaceChildren();

    for (const item of items) {
      const row = document.createElement("article");
      row.className = "demo-cart-item";

      if (item.image) {
        const image = document.createElement("img");
        image.src = item.image;
        image.alt = "";
        image.loading = "lazy";
        row.append(image);
      }

      const details = document.createElement("div");
      details.className = "demo-cart-item-details";

      const title = document.createElement("h3");
      title.textContent = item.title;
      details.append(title);

      const price = document.createElement("p");
      price.textContent = currency.format(item.price);
      details.append(price);

      const controls = document.createElement("div");
      controls.className = "demo-cart-quantity";

      const decrease = document.createElement("button");
      decrease.type = "button";
      decrease.textContent = "−";
      decrease.setAttribute("aria-label", `Decrease quantity of ${item.title}`);
      decrease.dataset.cartAction = "decrease";
      decrease.dataset.cartId = item.id;

      const quantity = document.createElement("span");
      quantity.textContent = String(item.quantity);
      quantity.setAttribute("aria-label", "Quantity");

      const increase = document.createElement("button");
      increase.type = "button";
      increase.textContent = "+";
      increase.setAttribute("aria-label", `Increase quantity of ${item.title}`);
      increase.dataset.cartAction = "increase";
      increase.dataset.cartId = item.id;

      controls.append(decrease, quantity, increase);
      details.append(controls);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "demo-cart-remove";
      remove.textContent = "Remove";
      remove.dataset.cartAction = "remove";
      remove.dataset.cartId = item.id;
      details.append(remove);

      row.append(details);
      itemList.append(row);
    }
  }

  function openDrawer() {
    previousFocus = document.activeElement;
    previousBodyOverflow = document.body.style.overflow;
    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    cartTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "true"));
    closeButton.focus();
  }

  function closeDrawer() {
    drawer.hidden = true;
    document.body.style.overflow = previousBodyOverflow;
    cartTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus();
    }
  }

  function productForButton(button) {
    const form = button.closest("form");
    const card = button.closest(".products-single-item");
    const productDetails = button.closest(".pd-info");
    const titleElement = card?.querySelector(".product-title") ||
      productDetails?.querySelector(".pd-name") ||
      document.querySelector(".pd-info .pd-name, h1.heading-style-h1, h1");
    const priceElement = card?.querySelector(".ppr") ||
      productDetails?.querySelector(".pd-price .pd-now, .pd-now");
    const imageElement = card?.querySelector(".products-image") ||
      document.querySelector(".pd-main-img, .section-product-details img");
    const priceText = priceElement?.textContent || "";
    const priceMatch = priceText.replace(/,/g, "").match(/-?\d+(?:\.\d{1,2})?/);
    const price = priceMatch ? Number(priceMatch[0]) : Number.NaN;
    const id = form?.getAttribute("data-commerce-product-id");
    const title = titleElement?.textContent?.trim();

    if (!id || !title || !Number.isFinite(price) || price < 0) {
      return null;
    }

    return {
      id,
      title,
      price,
      image: imageElement?.currentSrc || imageElement?.src || "",
    };
  }

  function addProduct(button) {
    const product = productForButton(button);
    if (!product) {
      feedback.textContent = "This product could not be added to the demo cart.";
      openDrawer();
      return;
    }

    feedback.textContent = "";
    const existing = items.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      items.push({ ...product, quantity: 1 });
    }

    saveItems();
    renderItems();
    openDrawer();
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const addButton = event.target.closest('[data-node-type="demo-add-to-cart-button"]');
    if (addButton) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      addProduct(addButton);
      return;
    }

    const trigger = event.target.closest('[data-node-type="demo-cart-open-link"]');
    if (trigger) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      openDrawer();
    }
  }, true);

  document.addEventListener("submit", (event) => {
    if (event.target instanceof HTMLFormElement && event.target.matches('[data-node-type="demo-add-to-cart-form"]')) {
      event.preventDefault();
    }
  }, true);

  drawer.addEventListener("click", (event) => {
    if (event.target === drawer || event.target === closeButton) {
      closeDrawer();
      return;
    }

    if (!(event.target instanceof Element)) {
      return;
    }

    const actionButton = event.target.closest("[data-cart-action]");
    if (!actionButton) {
      return;
    }

    const { cartAction, cartId } = actionButton.dataset;
    const item = items.find((entry) => entry.id === cartId);
    if (!item) {
      return;
    }

    if (cartAction === "remove" || (cartAction === "decrease" && item.quantity === 1)) {
      items = items.filter((entry) => entry.id !== cartId);
    } else if (cartAction === "increase") {
      item.quantity += 1;
    } else if (cartAction === "decrease") {
      item.quantity -= 1;
    }

    saveItems();
    renderItems();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      closeDrawer();
    }
  });

  renderItems();
})();
