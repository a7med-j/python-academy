(() => {
  "use strict";

  const EDITOR_IDS = ["taskEditor", "exampleEditor", "debugEditor", "freeEditor", "challengeEditor"];
  const BUILTINS = [
    ["print", "print(*values) — عرض القيم والنتائج"],
    ["input", "input(prompt) — استقبال إدخال من المستخدم"],
    ["len", "len(value) — حساب عدد العناصر"],
    ["type", "type(value) — معرفة نوع البيانات"],
    ["int", "int(value) — تحويل إلى عدد صحيح"],
    ["float", "float(value) — تحويل إلى عدد عشري"],
    ["str", "str(value) — تحويل إلى نص"],
    ["bool", "bool(value) — تحويل إلى قيمة منطقية"],
    ["list", "list(iterable) — إنشاء قائمة"],
    ["tuple", "tuple(iterable) — إنشاء مجموعة ثابتة"],
    ["dict", "dict() — إنشاء قاموس"],
    ["set", "set() — إنشاء مجموعة فريدة"],
    ["range", "range(stop) — إنشاء تسلسل أرقام"],
    ["sum", "sum(iterable) — جمع العناصر"],
    ["min", "min(iterable) — أصغر قيمة"],
    ["max", "max(iterable) — أكبر قيمة"],
    ["abs", "abs(number) — القيمة المطلقة"],
    ["round", "round(number) — تقريب العدد"],
    ["sorted", "sorted(iterable) — ترتيب العناصر"],
    ["reversed", "reversed(sequence) — عكس الترتيب"],
    ["enumerate", "enumerate(iterable) — العنصر مع رقمه"],
    ["zip", "zip() — دمج عناصر متتابعة"],
    ["map", "map(function, iterable) — تطبيق دالة"],
    ["filter", "filter(function, iterable) — تصفية العناصر"],
    ["any", "any(iterable) — هل يوجد عنصر صحيح؟"],
    ["all", "all(iterable) — هل جميع العناصر صحيحة؟"],
    ["pow", "pow(x, y) — حساب الأس"],
    ["divmod", "divmod(a, b) — القسمة والباقي"],
    ["ord", "ord(character) — رمز الحرف"],
    ["chr", "chr(number) — تحويل الرمز إلى حرف"],
    ["help", "help(object) — المساعدة"],
    ["id", "id(object) — معرّف الكائن"],
    ["isinstance", "isinstance(value, type) — فحص النوع"],
    ["super", "super() — الوصول إلى الصنف الأب"],
    ["open", "open(file) — فتح ملف"],
    ["exit", "exit() — إنهاء الجلسة"]
  ];
  const KEYWORDS = [
    ["if", "شرط — تنفيذ الكود عند تحقق الشرط"],
    ["elif", "شرط إضافي"],
    ["else", "الفرع البديل"],
    ["for", "حلقة تكرار"],
    ["while", "حلقة تكرار بشرط"],
    ["in", "الانتماء أو المرور على العناصر"],
    ["not", "النفي المنطقي"],
    ["and", "و — تحقق الشرطين"],
    ["or", "أو — تحقق أحد الشرطين"],
    ["break", "إيقاف الحلقة"],
    ["continue", "الانتقال إلى التكرار التالي"],
    ["pass", "تعليمة فارغة مؤقتة"],
    ["def", "تعريف دالة"],
    ["return", "إرجاع نتيجة من الدالة"],
    ["class", "تعريف صنف"],
    ["import", "استيراد مكتبة"],
    ["from", "استيراد جزء من مكتبة"],
    ["as", "اسم بديل"],
    ["try", "بدء معالجة الأخطاء"],
    ["except", "التعامل مع الخطأ"],
    ["finally", "تنفيذ نهائي بعد المحاولة"],
    ["raise", "إطلاق خطأ"],
    ["with", "إدارة سياق"],
    ["lambda", "إنشاء دالة مختصرة"],
    ["yield", "إرجاع قيمة من مولّد"],
    ["global", "استخدام متغير عام"],
    ["nonlocal", "استخدام متغير من النطاق الخارجي"],
    ["assert", "التحقق من شرط"],
    ["del", "حذف عنصر أو متغير"],
    ["True", "قيمة منطقية صحيحة"],
    ["False", "قيمة منطقية خاطئة"],
    ["None", "عدم وجود قيمة"],
    ["self", "مرجع الكائن داخل الصنف"]
  ];
  const DOCS = new Map([...BUILTINS, ...KEYWORDS]);

  function codeWithoutCommentsAndStrings(source) {
    return source
      .replace(/#[^\n]*/g, " ")
      .replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:(?:\\.)|[^"\\])*"|'(?:(?:\\.)|[^'\\])*')/g, match => " ".repeat(match.length));
  }

  function collectVariables(source) {
    const clean = codeWithoutCommentsAndStrings(source);
    const found = new Set();
    const patterns = [
      /^\s*([A-Za-z_]\w*)\s*=(?!=)/gm,
      /^\s*([A-Za-z_]\w*)\s*:(?!=)/gm,
      /^\s*def\s+([A-Za-z_]\w*)\s*\(/gm,
      /^\s*class\s+([A-Za-z_]\w*)\b/gm,
      /^\s*for\s+([A-Za-z_]\w*)\s+in\b/gm,
      /^\s*import\s+([A-Za-z_]\w*)/gm,
      /^\s*from\s+([A-Za-z_]\w*)\s+import\b/gm
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(clean))) found.add(match[1]);
    }
    return [...found].filter(name => !DOCS.has(name)).sort();
  }

  function currentToken(editor) {
    const cursor = editor.selectionStart;
    const before = editor.value.slice(0, cursor);
    const match = before.match(/[A-Za-z_]\w*$/);
    if (!match) return null;
    const lineStart = before.lastIndexOf("\n") + 1;
    const line = before.slice(lineStart);
    if ((line.match(/["']/g) || []).length % 2 === 1) return null;
    return { word: match[0], start: cursor - match[0].length, end: cursor };
  }

  // ---- Indentation help: guide lines, "you are inside" bar, and on-screen Tab keys ----
  const INDENT = "    ";
  const nativeValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");

  function lineIndent(line) { return (line.match(/^ */) || [""])[0].length; }

  // Which block headers (lines ending with ":") contain the given line.
  function enclosingBlocks(lines, index) {
    const blocks = [];
    let target = index;
    while (target >= 0 && !lines[target].trim()) target--;
    if (target < 0) return blocks;
    let limit = lineIndent(lines[target]);
    // A caret on an empty line after a header counts as being inside that header.
    if (target < index && /:\s*(?:#.*)?$/.test(lines[target].trimEnd())) {
      blocks.unshift({ line: target, indent: limit });
    }
    for (let i = target - 1; i >= 0 && limit > 0; i--) {
      const text = lines[i];
      if (!text.trim()) continue;
      const indent = lineIndent(text);
      if (indent < limit) {
        if (/:\s*(?:#.*)?$/.test(text.trimEnd())) blocks.unshift({ line: i, indent });
        limit = indent;
      }
    }
    return blocks;
  }

  function addIndentTools(editor, wrapper) {
    const editorBackground = getComputedStyle(editor).backgroundColor;
    const toolbar = document.createElement("div");
    toolbar.className = "code-toolbar";
    const keys = [
      ["⇥", "إزاحة للداخل (Tab)", "indent"],
      ["⇤", "إزاحة للخارج", "outdent"],
      [":", "نقطتان", ":"],
      ["( )", "قوسان", "()"],
      ['" "', "علامتا تنصيص", '""'],
      ["=", "يساوي", "="]
    ];
    for (const [label, title, action] of keys) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-key" + (action === "indent" || action === "outdent" ? " code-key-main" : "");
      button.textContent = label;
      button.title = title;
      button.setAttribute("aria-label", title);
      // Keep the focus (and the phone keyboard) on the editor.
      button.addEventListener("pointerdown", event => event.preventDefault());
      button.addEventListener("mousedown", event => event.preventDefault());
      button.addEventListener("click", () => { runKey(editor, action); editor.focus(); });
      toolbar.appendChild(button);
    }
    const context = document.createElement("div");
    context.className = "code-context";
    context.setAttribute("aria-live", "polite");
    wrapper.insertBefore(context, editor);
    wrapper.insertBefore(toolbar, context);

    const guides = document.createElement("div");
    guides.className = "code-guides";
    guides.setAttribute("aria-hidden", "true");
    wrapper.insertBefore(guides, editor);
    wrapper.classList.add("has-guides");

    const copyStyle = () => {
      const style = getComputedStyle(editor);
      for (const name of ["fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "tabSize",
        "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth",
        "borderBottomWidth", "borderLeftWidth", "borderRadius", "direction", "textAlign", "unicodeBidi", "boxSizing"]) {
        guides.style[name] = style[name];
      }
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.6;
      guides.style.setProperty("--code-line", lineHeight + "px");
      guides.style.backgroundColor = editorBackground;
      guides.style.top = editor.offsetTop + "px";
      guides.style.left = editor.offsetLeft + "px";
      guides.style.width = editor.offsetWidth + "px";
      guides.style.height = editor.offsetHeight + "px";
    };

    let lastValue = null, lastCaretLine = -1;
    const paint = force => {
      const value = nativeValue.get.call(editor);
      const lines = value.split("\n");
      const caretLine = value.slice(0, editor.selectionStart).split("\n").length - 1;
      if (!force && value === lastValue && caretLine === lastCaretLine) return;
      lastValue = value; lastCaretLine = caretLine;
      const blocks = enclosingBlocks(lines, caretLine);
      const inner = blocks[blocks.length - 1];
      let activeFrom = -1, activeTo = -1;
      if (inner) {
        activeFrom = inner.line + 1;
        activeTo = activeFrom;
        for (let i = activeFrom; i < lines.length; i++) {
          if (lines[i].trim() && lineIndent(lines[i]) <= inner.indent) break;
          if (lines[i].trim() || i <= caretLine) activeTo = i;
        }
      }
      const fragment = document.createDocumentFragment();
      lines.forEach((line, i) => {
        const row = document.createElement("div");
        row.className = "code-guide-line";
        // Empty lines inside a block borrow the indentation of the next code line.
        let indent = lineIndent(line);
        if (!line.trim()) {
          let next = i + 1, prev = i - 1;
          while (next < lines.length && !lines[next].trim()) next++;
          while (prev >= 0 && !lines[prev].trim()) prev--;
          const after = next < lines.length ? lineIndent(lines[next]) : 0;
          const before = prev >= 0 ? lineIndent(lines[prev]) + (/:\s*(?:#.*)?$/.test(lines[prev].trimEnd()) ? INDENT.length : 0) : 0;
          indent = Math.max(indent, Math.min(before, after));
          if (i === caretLine && inner) indent = Math.max(indent, inner.indent + INDENT.length);
        }
        const levels = Math.floor(indent / INDENT.length);
        for (let level = 0; level < levels; level++) {
          const guide = document.createElement("span");
          guide.className = "code-guide";
          if (inner && level === inner.indent / INDENT.length && i >= activeFrom && i <= activeTo) guide.classList.add("is-active");
          guide.textContent = INDENT;
          row.appendChild(guide);
        }
        row.appendChild(document.createTextNode(line.slice(levels * INDENT.length) || " "));
        fragment.appendChild(row);
      });
      guides.replaceChildren(fragment);
      guides.scrollTop = editor.scrollTop;
      guides.scrollLeft = editor.scrollLeft;
      if (blocks.length) {
        context.textContent = "";
        const label = document.createElement("span");
        label.className = "code-context-label";
        label.textContent = "أنت داخل:";
        context.appendChild(label);
        blocks.forEach((block, n) => {
          if (n) context.appendChild(document.createTextNode(" ← "));
          const code = document.createElement("bdi");
          code.dir = "ltr";
          code.className = "code-context-item" + (n === blocks.length - 1 ? " is-active" : "");
          code.textContent = lines[block.line].trim().replace(/\s*#.*$/, "");
          context.appendChild(code);
        });
        context.classList.remove("is-empty");
      } else {
        context.textContent = "أنت في المستوى الرئيسي (خارج أي if أو حلقة)";
        context.classList.add("is-empty");
      }
    };

    // Programmatic changes (loading a lesson, reset) must repaint the guides too.
    Object.defineProperty(editor, "value", {
      configurable: true,
      get() { return nativeValue.get.call(this); },
      set(next) { nativeValue.set.call(this, next); paint(true); }
    });
    const refresh = () => paint(false);
    editor.addEventListener("input", () => paint(true));
    for (const name of ["click", "keyup", "focus", "select"]) editor.addEventListener(name, refresh);
    document.addEventListener("selectionchange", () => { if (document.activeElement === editor) refresh(); });
    editor.addEventListener("scroll", () => { guides.scrollTop = editor.scrollTop; guides.scrollLeft = editor.scrollLeft; }, { passive: true });
    const relayout = () => { copyStyle(); paint(true); };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(editor);
    window.addEventListener("resize", relayout, { passive: true });
    relayout();
  }

  function selectedLineRange(value, start, end) {
    const first = value.lastIndexOf("\n", start - 1) + 1;
    let last = value.indexOf("\n", end > start && value[end - 1] === "\n" ? end - 1 : end);
    if (last < 0) last = value.length;
    return [first, last];
  }

  function runKey(editor, action) {
    const value = editor.value;
    const start = editor.selectionStart, end = editor.selectionEnd;
    if (action === "indent" || action === "outdent") {
      const [first, last] = selectedLineRange(value, start, end);
      const lines = value.slice(first, last).split("\n");
      let shiftStart = 0, shiftTotal = 0;
      const updated = lines.map((line, n) => {
        if (action === "indent") {
          if (n === 0) shiftStart = INDENT.length;
          shiftTotal += INDENT.length;
          return INDENT + line;
        }
        const remove = Math.min(lineIndent(line), INDENT.length);
        if (n === 0) shiftStart = -Math.min(remove, start - first);
        shiftTotal -= remove;
        return line.slice(remove);
      });
      editor.setRangeText(updated.join("\n"), first, last, "preserve");
      const newStart = Math.max(first, start + shiftStart);
      const newEnd = start === end ? newStart : Math.max(newStart, end + shiftTotal);
      editor.setSelectionRange(newStart, newEnd);
    } else {
      const pair = action.length === 2;
      editor.setRangeText(action, start, end, "end");
      if (pair) editor.setSelectionRange(start + 1, start + 1);
    }
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function createEditor(editor) {
    if (!editor || editor.dataset.autocompleteReady === "true") return;
    editor.dataset.autocompleteReady = "true";

    const wrapper = document.createElement("div");
    wrapper.className = "python-editor-autocomplete";
    editor.parentNode.insertBefore(wrapper, editor);
    wrapper.appendChild(editor);

    const menu = document.createElement("div");
    menu.className = "python-suggestions hidden";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", "اقتراحات Python");
    wrapper.appendChild(menu);
    addIndentTools(editor, wrapper);

    let items = [];
    let active = 0;
    let token = null;
    const viewport = window.visualViewport || null;
    const isMobileEditor = () => window.matchMedia("(max-width: 700px)").matches;

    // On phones, keep suggestions in the visible visual viewport, above the keyboard.
    const positionMenu = () => {
      if (menu.classList.contains("hidden")) return;
      if (!isMobileEditor()) {
        menu.classList.remove("is-floating");
        menu.style.removeProperty("top");
        menu.style.removeProperty("left");
        menu.style.removeProperty("width");
        menu.style.removeProperty("max-height");
        return;
      }

      const rect = editor.getBoundingClientRect();
      const viewportTop = viewport ? viewport.offsetTop : 0;
      const viewportBottom = viewport
        ? viewport.offsetTop + viewport.height
        : window.innerHeight;
      const gap = 8;
      const availableHeight = Math.max(90, viewportBottom - viewportTop - 2 * gap);
      const menuHeight = Math.min(menu.scrollHeight || 210, 210, availableHeight);
      const belowTop = rect.bottom + 6;
      const maxTop = viewportBottom - menuHeight - gap;
      const top = belowTop + menuHeight <= viewportBottom - gap
        ? belowTop
        : Math.max(viewportTop + gap, maxTop);

      menu.classList.add("is-floating");
      menu.style.top = Math.round(top) + "px";
      menu.style.left = Math.round(Math.max(6, rect.left)) + "px";
      menu.style.width = Math.round(Math.min(rect.width, window.innerWidth - 12)) + "px";
      menu.style.maxHeight = Math.round(availableHeight) + "px";
    };

    const hide = () => {
      menu.classList.add("hidden");
      menu.replaceChildren();
      items = [];
      token = null;
    };

    const choose = item => {
      if (!token || !item) return;
      const value = editor.value;
      const insertion = item.kind === "function" ? item.name + "()" : item.name;
      const caret = token.start + (item.kind === "function" ? item.name.length + 1 : item.name.length);
      editor.value = value.slice(0, token.start) + insertion + value.slice(token.end);
      editor.focus();
      editor.setSelectionRange(caret, caret);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      hide();
    };

    const render = () => {
      menu.replaceChildren();
      items.slice(0, 9).forEach((item, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "python-suggestion" + (index === active ? " is-active" : "");
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", index === active ? "true" : "false");

        const name = document.createElement("span");
        name.className = "python-suggestion-name";
        name.textContent = item.name;
        const detail = document.createElement("span");
        detail.className = "python-suggestion-detail";
        detail.textContent = item.detail;
        const kind = document.createElement("span");
        kind.className = "python-suggestion-kind";
        kind.textContent = item.kind === "variable" ? "متغير" : item.kind === "function" ? "دالة" : "كلمة";

        option.append(name, kind, detail);
        option.addEventListener("mousedown", event => event.preventDefault());
        option.addEventListener("click", () => choose(item));
        menu.appendChild(option);
      });
      menu.classList.remove("hidden");
      positionMenu();
    };

    const update = () => {
      const nextToken = currentToken(editor);
      if (!nextToken || !nextToken.word) return hide();
      token = nextToken;
      const prefix = token.word.toLowerCase();
      const variables = collectVariables(editor.value).map(name => ({
        name, kind: "variable", detail: "متغير عرّفته في هذا المحرر"
      }));
      const builtins = BUILTINS.map(([name, detail]) => ({
        name, kind: "function", detail
      }));
      const keywords = KEYWORDS.map(([name, detail]) => ({
        name, kind: "keyword", detail
      }));
      const all = [...variables, ...builtins, ...keywords];
      const seen = new Set();
      items = all.filter(item => {
        const key = item.name.toLowerCase();
        if (!key.startsWith(prefix) || seen.has(key)) return false;
        seen.add(key);
        return true;
      }).sort((a, b) => {
        const aExact = a.name.toLowerCase() === prefix ? 0 : 1;
        const bExact = b.name.toLowerCase() === prefix ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const order = { variable: 0, function: 1, keyword: 2 };
        return order[a.kind] - order[b.kind] || a.name.localeCompare(b.name);
      });
      if (!items.length) return hide();
      active = 0;
      render();
    };

    // After a new line: keep the indentation of the line above, and add one level after a colon.
    // Done on "input" (not keydown) because phone keyboards often send no usable Enter key event.
    editor.addEventListener("input", event => {
      const newLine = event.inputType === "insertLineBreak" || event.inputType === "insertParagraph" ||
        (typeof event.data === "string" && event.data.endsWith("\n"));
      if (!newLine || editor.selectionStart !== editor.selectionEnd) return;
      const caret = editor.selectionStart;
      const value = editor.value;
      if (value[caret - 1] !== "\n") return;
      const prevEnd = caret - 1;
      const prevStart = value.lastIndexOf("\n", prevEnd - 1) + 1;
      const previous = value.slice(prevStart, prevEnd);
      const indent = (previous.match(/^ */) || [""])[0];
      const extra = /:\s*(?:#.*)?$/.test(previous.trimEnd()) ? "    " : "";
      if (indent || extra) editor.setRangeText(indent + extra, caret, caret, "end");
    });
    editor.addEventListener("input", update);
    editor.addEventListener("click", update);
    editor.addEventListener("keyup", event => {
      if (!["ArrowUp", "ArrowDown", "Enter", "Tab", "Escape"].includes(event.key)) update();
    });
    editor.addEventListener("keydown", event => {
      const suggestionsOpen = !menu.classList.contains("hidden") && items.length > 0;

      // Tab inserts four spaces; Shift+Tab removes one indentation level.
      if (event.key === "Tab" && !suggestionsOpen) {
        event.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const value = editor.value;
        if (event.shiftKey) {
          const lineStart = value.lastIndexOf("\n", start - 1) + 1;
          const linePrefix = value.slice(lineStart, start);
          const remove = linePrefix.match(/^ {1,4}/)?.[0].length || 0;
          if (remove) {
            editor.setRangeText("", lineStart, lineStart + remove, "end");
            editor.dispatchEvent(new Event("input", { bubbles: true }));
          }
        } else if (start !== end && value.slice(start, end).includes("\n")) {
          const firstLine = value.lastIndexOf("\n", start - 1) + 1;
          const selected = value.slice(firstLine, end);
          const lines = selected.split("\n");
          const updated = lines.map(line => "    " + line).join("\n");
          editor.setRangeText(updated, firstLine, end, "select");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          editor.setRangeText("    ", start, end, "end");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
        }
        hide();
        return;
      }

      if (!suggestionsOpen) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        active = (active + 1) % Math.min(items.length, 9);
        render();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        active = (active - 1 + Math.min(items.length, 9)) % Math.min(items.length, 9);
        render();
      } else if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        choose(items[active]);
      } else if (event.key === "Escape") {
        event.preventDefault();
        hide();
      }
    });
    editor.addEventListener("blur", () => window.setTimeout(hide, 180));
    editor.addEventListener("focus", update);
    editor.addEventListener("scroll", positionMenu, { passive: true });
    window.addEventListener("resize", positionMenu, { passive: true });
    window.addEventListener("scroll", positionMenu, { passive: true });
    if (viewport) {
      viewport.addEventListener("resize", positionMenu, { passive: true });
      viewport.addEventListener("scroll", positionMenu, { passive: true });
    }
  }

  function init() {
    EDITOR_IDS.forEach(id => createEditor(document.getElementById(id)));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
