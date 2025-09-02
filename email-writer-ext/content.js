console.log("Email Writer Content script loaded");

function createPanel(toolbar) {
    const panel = document.createElement('div');
    panel.className = 'ai-panel';

    const fields = document.createElement('div');
    fields.className = 'ai-panel-fields';

    const modeWrap = document.createElement('div');
    const modeLabel = document.createElement('div');
    modeLabel.className = 'ai-label';
    modeLabel.textContent = 'Mode';
    const modeSelect = document.createElement('select');
    modeSelect.className = 'ai-input';
    modeSelect.innerHTML = `
        <option value="reply">Reply</option>
        <option value="compose">New Email</option>
    `;
    modeWrap.appendChild(modeLabel);
    modeWrap.appendChild(modeSelect);

    const toneWrap = document.createElement('div');
    const toneLabel = document.createElement('div');
    toneLabel.className = 'ai-label';
    toneLabel.textContent = 'Tone (optional)';
    const toneSelect = document.createElement('select');
    toneSelect.className = 'ai-input';
    toneSelect.innerHTML = `
        <option value=""></option>
        <option value="professional">Professional</option>
        <option value="casual">Casual</option>
        <option value="friendly">Friendly</option>
    `;
    toneWrap.appendChild(toneLabel);
    toneWrap.appendChild(toneSelect);

    const guidanceWrap = document.createElement('div');
    guidanceWrap.style.gridColumn = '1 / -1';
    const guidanceLabel = document.createElement('div');
    guidanceLabel.className = 'ai-label';
    guidanceLabel.textContent = 'Additional guidance (optional)';
    const guidanceInput = document.createElement('input');
    guidanceInput.className = 'ai-input';
    guidanceInput.type = 'text';
    guidanceWrap.appendChild(guidanceLabel);
    guidanceWrap.appendChild(guidanceInput);

    const contextWrap = document.createElement('div');
    contextWrap.style.gridColumn = '1 / -1';
    const contextLabel = document.createElement('div');
    contextLabel.className = 'ai-label';
    contextLabel.textContent = 'Context (shown in New Email mode)';
    const contextTextarea = document.createElement('textarea');
    contextTextarea.className = 'ai-textarea';
    contextTextarea.rows = 3;
    contextWrap.style.display = 'none';
    contextWrap.appendChild(contextLabel);
    contextWrap.appendChild(contextTextarea);

    const actions = document.createElement('div');
    actions.className = 'ai-panel-actions';

    const button = document.createElement('button');
    button.className = 'ai-button';
    button.textContent = 'Generate';

    actions.appendChild(button);

    fields.appendChild(modeWrap);
    fields.appendChild(toneWrap);
    fields.appendChild(guidanceWrap);
    fields.appendChild(contextWrap);
    panel.appendChild(fields);
    panel.appendChild(actions);

    toolbar.parentElement.insertBefore(panel, toolbar.nextSibling);

    return { panel, button, modeSelect, toneSelect, guidanceInput, contextTextarea, contextWrap };
}

function getEmailContent() {
    const selectors = [
        ".h7",
        '.a3s.aiL',
        '.gmail_quote',
        '[role="presentation"]'
    ];

    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content) {
            return content.innerText.trim();
        }
        return '';
    }
}

function findComposeToolbar() {
    const selectors = [
        ".btC",
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];

    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar) {
            return toolbar;
        }
    }
    return null;
}

function injectPanel() {
    const existingPanel = document.querySelector('.ai-panel');
    if (existingPanel) {
        existingPanel.remove();
    }

    const toolbar = findComposeToolbar();
    if (!toolbar) {
        console.log("Compose toolbar not found");
        return;
    }

    console.log("Toolbar found, creating AI panel");
    const { button, modeSelect, toneSelect, guidanceInput, contextTextarea, contextWrap } = createPanel(toolbar);

    const updateContextVisibility = () => {
        const show = (modeSelect.value || 'reply') === 'compose';
        contextWrap.style.display = show ? 'block' : 'none';
    };
    modeSelect.addEventListener('change', updateContextVisibility);
    updateContextVisibility();

    button.addEventListener('click', async () => {
        try {
            button.textContent = 'Generating...';
            button.disabled = true;

            const mode = modeSelect.value || 'reply';
            const tone = toneSelect.value || '';
            const guidance = guidanceInput.value || '';
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            const emailContent = mode === 'reply' ? getEmailContent() : (contextTextarea.value || '');

            const response = await fetch('http://localhost:8080/api/email/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ emailContent, tone, mode, guidance })
            });

            if (!response.ok) {
                throw new Error('API request failed');
            }

            const generated = await response.text();

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generated);
            } else {
                console.error('Compose box was not found');
            }
        } catch (error) {
            console.error(error);
            alert('Error generating text. Please try again.');
        } finally {
            button.textContent = 'Generate';
            button.disabled = false;
        }
    });
}
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElements = addedNodes.some(
            node =>
                node.nodeType === Node.ELEMENT_NODE &&
                (node.matches(".aDh, .btC, [role='dialog']") ||
                    node.querySelector(".aDh, .btC, [role='dialog']"))
        );
        if (hasComposeElements) {
            console.log("Compose elements found");
            setTimeout(injectPanel, 500);
        }
    }
});

observer.observe(document.body, { childList: true, subtree: true });