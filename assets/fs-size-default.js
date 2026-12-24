/*
 * Default size selection (Funky Simplicity).
 * On first load a product starts on size S, or M when S is sold out.
 * If neither is available, no size is preselected and Add to cart waits for a choice.
 * A link that already names a variant (?variant=) is always respected, and so is any
 * choice the customer has made.
 */
(() => {
  const SIZE_NAME = /size|maat|størrelse|grootte|größe/i;
  const handled = new WeakSet();

  function scopeOf(picker) {
    return (
      picker.closest('quick-add-dialog, dialog, product-form-component, .product-details, .product-information, section') ||
      document
    );
  }

  function setPrompt(picker, sizeName) {
    const inputs = picker.querySelectorAll(`input[type="radio"][data-option-name="${CSS.escape(sizeName)}"]`);
    if (!inputs.length) return;
    inputs.forEach((input) => {
      input.checked = false;
      input.dataset.currentChecked = 'false';
    });
    const fieldset = inputs[0].closest('fieldset');
    const legendValue = fieldset && fieldset.querySelector('[data-selected-value]');
    if (legendValue) legendValue.textContent = ((window.FS_T && window.FS_T.selectASize) || 'Select a size');

    const scope = scopeOf(picker);
    scope.classList.add('fs-size-required');
    scope.querySelectorAll('button[name="add"]').forEach((button) => {
      button.disabled = true;
      button.dataset.fsSelectSize = 'true';
      const label = Array.from(button.childNodes).find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
      );
      if (label) label.textContent = ((window.FS_T && window.FS_T.selectASize) || 'Select a size');
    });

    picker.addEventListener(
      'change',
      (event) => {
        if (event.target.matches && event.target.matches(`input[data-option-name="${CSS.escape(sizeName)}"]`)) {
          scope.classList.remove('fs-size-required');
        }
      },
      { once: false }
    );
  }

  function apply(picker) {
    if (handled.has(picker)) return;
    const configEl = picker.querySelector('script[data-fs-default]');
    if (!configEl) return;
    handled.add(picker);

    let config;
    try {
      config = JSON.parse(configEl.textContent);
    } catch (error) {
      return;
    }
    if (!config || config.mode === 'none') return;

    const inQuickAdd = Boolean(picker.closest('quick-add-dialog, dialog, product-card'));
    const onProductPage = picker.dataset.templateProductMatch === 'true' && !inQuickAdd;
    if (onProductPage && new URL(window.location.href).searchParams.has('variant')) return;

    const names = Array.isArray(config.names) ? config.names : [];
    const sizeName = names.find((name) => SIZE_NAME.test(name));
    if (!sizeName) return;

    if (config.mode === 'prompt') {
      setPrompt(picker, sizeName);
      return;
    }

    const values = Array.isArray(config.values) ? config.values : [];
    let changed = false;
    let sizeInput = null;

    names.forEach((name, index) => {
      const value = values[index];
      if (value == null) return;
      const input = Array.from(
        picker.querySelectorAll(`input[type="radio"][data-option-name="${CSS.escape(name)}"]`)
      ).find((candidate) => candidate.value === value);
      if (!input) return;
      if (!input.checked) {
        input.checked = true;
        changed = true;
      }
      if (name === sizeName) sizeInput = input;
    });

    if (!changed || !sizeInput) return;
    sizeInput.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches('variant-picker')) apply(root);
    root.querySelectorAll('variant-picker').forEach(apply);
  }

  function start() {
    customElements.whenDefined('variant-picker').then(() => {
      scan(document);
      new MutationObserver((mutations) => {
        mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => scan(node)));
      }).observe(document.body, { childList: true, subtree: true });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
