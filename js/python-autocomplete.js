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
          const lineStart = value.lastIndexOf("\\n", start - 1) + 1;
          const linePrefix = value.slice(lineStart, start);
          const remove = linePrefix.match(/^ {1,4}/)?.[0].length || 0;
          if (remove) {
            editor.setRangeText("", lineStart, lineStart + remove, "end");
            editor.dispatchEvent(new Event("input", { bubbles: true }));
          }
        } else if (start !== end && value.slice(start, end).includes("\\n")) {
          const firstLine = value.lastIndexOf("\\n", start - 1) + 1;
          const selected = value.slice(firstLine, end);
          const lines = selected.split("\\n");
          const updated = lines.map(line => "    " + line).join("\\n");
          editor.setRangeText(updated, firstLine, end, "select");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          editor.setRangeText("    ", start, end, "end");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
        }
        hide();
        return;
      }

      // Continue the current indentation after Enter; add one level after a colon.
      if (event.key === "Enter" && !suggestionsOpen && !event.shiftKey) {
        const start = editor.selectionStart;
        const before = editor.value.slice(0, start);
        const line = before.slice(before.lastIndexOf("\\n") + 1);
        const indent = (line.match(/^ */) || [""])[0];
        const extra = /:\\s*(?:#.*)?$/.test(line.trimEnd()) ? "    " : "";
        if (indent || extra) {
          event.preventDefault();
          editor.setRangeText("\\n" + indent + extra, start, editor.selectionEnd, "end");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
          hide();
          return;
        }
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
