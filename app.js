'use strict';

/*
 * Page behaviour: reads the form, shows the live preview and field errors, copies the signature.
 * The signature itself is built in signature.js.
 */
(() => {
    const { FIELD_IDS, validate, buildSignature, toPlainText } = SignatureGenerator;

    const COPY_LABEL = 'Copy signature';
    const COPIED_LABEL = 'Copied ✓';
    const COPIED_LABEL_DURATION_MS = 2500;

    const STATUS = {
        fixFields: 'Fix the highlighted fields to copy the signature.',
        copied: 'Signature copied. Paste it into your email client’s signature settings.',
        copyFailed: 'Copy failed. Select the signature in the preview and copy it manually.',
    };

    const form = document.getElementById('signatureForm');
    const preview = document.getElementById('signaturePreview');
    const previewEmpty = document.getElementById('previewEmpty');
    const copyButton = document.getElementById('copyButton');
    const resetButton = document.getElementById('resetButton');
    const status = document.getElementById('status');
    const inputs = Object.fromEntries(FIELD_IDS.map((id) => [id, document.getElementById(id)]));

    // Fields the user has already left. Only these show errors, so nothing turns red while typing.
    const touchedFields = new Set();
    let copiedTimer;

    function readValues() {
        return Object.fromEntries(FIELD_IDS.map((id) => [id, inputs[id].value.trim()]));
    }

    function setStatus(message, isError = false) {
        status.textContent = message;
        status.classList.toggle('is-error', isError);
    }

    // Shows the message under the field, or clears the field's error when the message is empty.
    function showFieldError(id, message) {
        const input = inputs[id];
        const field = input.closest('.field');
        let errorEl = field.querySelector('.field-error');

        if (!message) {
            field.classList.remove('has-error');
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
            if (errorEl) errorEl.remove();
            return;
        }

        if (!errorEl) {
            errorEl = document.createElement('p');
            errorEl.className = 'field-error';
            errorEl.id = `${id}-error`;
            field.appendChild(errorEl);
        }
        errorEl.textContent = message;
        field.classList.add('has-error');
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', errorEl.id);
    }

    // Re-renders the preview, field errors and copy button from the current form values.
    function updatePreview() {
        const { errors, data } = validate(readValues());
        const errorIds = Object.keys(errors);
        const hasRequired = Boolean(data.name && data.position);

        FIELD_IDS.forEach((id) => showFieldError(id, touchedFields.has(id) ? errors[id] : ''));

        preview.innerHTML = hasRequired ? buildSignature(data) : '';
        previewEmpty.hidden = hasRequired;
        copyButton.disabled = errorIds.length > 0;

        const hasVisibleErrors = errorIds.some((id) => touchedFields.has(id));
        if (hasRequired && hasVisibleErrors) {
            setStatus(STATUS.fixFields, true);
        } else {
            setStatus('');
        }
    }

    // Returns the form to its default values (empty details, corporate social links).
    function resetForm() {
        form.reset();
        touchedFields.clear();
        updatePreview();
        inputs.name.focus();
    }

    // Fallback for browsers without the async Clipboard API (or pages opened without HTTPS):
    // select the rendered signature and copy the selection.
    function copyBySelection(element) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(element);
        selection.removeAllRanges();
        selection.addRange(range);
        const copied = document.execCommand('copy');
        selection.removeAllRanges();
        if (!copied) throw new Error('Your browser blocked copying.');
    }

    async function writeToClipboard(signature) {
        if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
            try {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        'text/html': new Blob([signature.innerHTML], { type: 'text/html' }),
                        'text/plain': new Blob([toPlainText(signature.textContent)], { type: 'text/plain' }),
                    }),
                ]);
                return;
            } catch (err) {
                // Fall through to the selection-based copy.
            }
        }
        copyBySelection(signature);
    }

    function showCopiedLabel() {
        copyButton.textContent = COPIED_LABEL;
        copyButton.classList.add('is-copied');
        clearTimeout(copiedTimer);
        copiedTimer = setTimeout(() => {
            copyButton.textContent = COPY_LABEL;
            copyButton.classList.remove('is-copied');
        }, COPIED_LABEL_DURATION_MS);
    }

    async function copySignature() {
        try {
            await writeToClipboard(preview);
            showCopiedLabel();
            setStatus(STATUS.copied);
        } catch (err) {
            setStatus(STATUS.copyFailed, true);
        }
    }

    FIELD_IDS.forEach((id) => {
        inputs[id].addEventListener('input', updatePreview);
        inputs[id].addEventListener('blur', () => {
            touchedFields.add(id);
            updatePreview();
        });
    });
    form.addEventListener('submit', (event) => event.preventDefault());
    copyButton.addEventListener('click', copySignature);
    resetButton.addEventListener('click', resetForm);

    updatePreview();
})();
