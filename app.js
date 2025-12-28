// =====================================================
// STATE & DOM
// =====================================================
// Uygulama açıldığında bildirim izni iste
if ("Notification" in window) {
    Notification.requestPermission().then(permission => {
        if (permission === "granted") {
            console.log("Bildirim izni alındı.");
        }
    });
}
let todos = [];
let currentFilter = "all";
let draggedTodo = null;
let currentLang = localStorage.getItem("lang") || "en";

// Swipe için değişkenler
let touchStartX = 0;
let touchEndX = 0;

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const dateInput = document.querySelector("#todo-date");
const list = document.querySelector("#todo-list");
const filterButtons = document.querySelectorAll(".filters button");
const themeBtn = document.querySelector("#theme-toggle");
const langBtn = document.querySelector("#lang-toggle");
const titleEl = document.querySelector("#app-title");
const voiceBtn = document.querySelector("#voice-btn");

// =====================================================
// TRANSLATIONS
// =====================================================

const translations = {
  en: {
    title: "What To Do?",
    placeholder: "Add a task...",
    add: "Add",
    all: "All",
    active: "Active",
    completed: "Completed",
    delete: "Delete",
    datePlaceholder: "MM.DD.YYYY"
  },
  tr: {
    title: "Sırada Ne Var?",
    placeholder: "Görev ekle...",
    add: "Ekle",
    all: "Hepsi",
    active: "Aktif",
    completed: "Tamamlanan",
    delete: "Sil",
    datePlaceholder: "GG.AA.YYYY"
  }
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (currentLang === "tr") {
    const d = String(date.getDate()).padStart(2, "0");
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const y = date.getFullYear();
    return `${d}.${m}.${y}`;
  }
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const y = date.getFullYear();
  return `${m}.${d}.${y}`;
}

// =====================================================
// LANGUAGE & UI
// =====================================================

function applyLanguage() {
  const t = translations[currentLang];
  titleEl.textContent = t.title;
  input.placeholder = t.placeholder;
  dateInput.placeholder = t.datePlaceholder;
  
  // Ana ekleme butonunu bul ve güncelle
  const mainAddBtn = document.querySelector("#main-add-btn");
  if (mainAddBtn) mainAddBtn.textContent = t.add;

  // Filtre butonlarını güncelle
  document.querySelector('[data-filter="all"]').textContent = t.all;
  document.querySelector('[data-filter="active"]').textContent = t.active;
  document.querySelector('[data-filter="completed"]').textContent = t.completed;

  langBtn.textContent = currentLang.toUpperCase();

  // Ses tanıma dilini güncelle
  if (recognition) {
    recognition.lang = currentLang === "tr" ? "tr-TR" : "en-US";
  }
}

function setActiveFilterUI() {
  filterButtons.forEach(btn => {
    if (btn.dataset.filter === currentFilter) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

// =====================================================
// STORAGE
// =====================================================

function saveTodos() {
  localStorage.setItem("todos", JSON.stringify(todos));
}

function checkDeadlines() {
    const now = new Date().toISOString().split('T')[0]; // Bugünün tarihi
    
    todos.forEach(todo => {
        if (todo.date === now && !todo.completed && !todo.notified) {
            sendNotification(todo.text);
            todo.notified = true; // Aynı görev için tekrar tekrar bildirim gitmesin
            saveTodos();
        }
    });
}

function sendNotification(taskText) {
    if (Notification.permission === "granted") {
        new Notification("Görev Hatırlatıcı! 📝", {
            body: `Bugün yapman gereken bir iş var: ${taskText}`,
            icon: "icons/icon-192x192.png"
        });
    }
}

// Her 1 dakikada bir tarihleri kontrol et
setInterval(checkDeadlines, 60000);

// =====================================================
// RENDER & LOGIC
// =====================================================

function renderTodos() {
    list.innerHTML = "";
    let filtered = todos;
    
    if (currentFilter === "active") filtered = todos.filter(t => !t.completed);
    if (currentFilter === "completed") filtered = todos.filter(t => t.completed);

    filtered.forEach((todo, index) => {
        const li = document.createElement("li");
        li.style.animationDelay = `${index * 0.05}s`;
        li.setAttribute("draggable", "true"); // Native sürükleme aktif

        // =====================================================
        // 1. SWIPE (SAĞA-SOLA KAYDIRMA) - SADECE GÖVDE İÇİN
        // =====================================================
        li.addEventListener('touchstart', (e) => {
            if (e.target.classList.contains('drag-handle')) return; // Handle'da swipe yapma
            touchStartX = e.changedTouches[0].screenX;
            li.style.transition = "none";
        }, {passive: true});

  // renderTodos içindeki touchmove kısmını bununla değiştirin
li.addEventListener('touchmove', (e) => {
    // 1. Eğer 3 çizgiye dokunulmuşsa swipe görselini çalıştırma (Sıralama başlıyor)
    if (e.target.classList.contains('drag-handle')) return;
    
    let currentX = e.changedTouches[0].screenX;
    let diff = currentX - touchStartX;
    
    // 2. Hareket eşiği: Yanlışlıkla titremeleri önlemek için 10px sınırı
    if (Math.abs(diff) < 10) return;

    // 3. Görsel Animasyonu Zorla: transform değerini inline olarak veriyoruz
    // Limit koyarak ekran dışına çok taşmasını engelliyoruz
    let moveX = Math.max(Math.min(diff, 150), -150);
    
    // Tarayıcıya bu hareketin bir kaydırma olduğunu ve görselleştirilmesi gerektiğini söylüyoruz
    requestAnimationFrame(() => {
        li.style.transform = `translateX(${moveX}px)`;
        
        if (moveX > 25) { // Sağa (Yeşil)
            li.style.backgroundColor = "rgba(76, 175, 80, 0.4)"; 
            li.style.borderLeft = "5px solid #4CAF50";
        } else if (moveX < -25) { // Sola (Kırmızı)
            li.style.backgroundColor = "rgba(255, 77, 77, 0.4)";
            li.style.borderRight = "5px solid #ff4d4d";
        }
    });
}, {passive: true});

li.addEventListener('touchend', (e) => {
    if (e.target.classList.contains('drag-handle')) return;
    
    // Dönüş animasyonunu yumuşat
    li.style.transition = "all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
    touchEndX = e.changedTouches[0].screenX;
    const diff = touchEndX - touchStartX;

    if (diff > 100) {
        li.style.transform = 'translateX(100%)';
        li.style.opacity = '0';
        if (!todo.completed) triggerSuccess(); 
        setTimeout(() => { todo.completed = !todo.completed; saveTodos(); renderTodos(); }, 300);
    } else if (diff < -100) {
        li.style.transform = 'translateX(-100%)';
        li.style.opacity = '0';
        setTimeout(() => { todos = todos.filter(t => t !== todo); saveTodos(); renderTodos(); }, 300);
    } else {
        // İptal durumunda her şeyi sıfırla
        li.style.transform = 'translateX(0)';
        li.style.backgroundColor = "";
        li.style.border = "";
    }
});

        // =====================================================
        // 2. NATIVE DRAG & DROP (YUKARI-AŞAĞI SIRALAMA)
        // =====================================================
        li.addEventListener("dragstart", () => {
            draggedTodo = todo;
            li.classList.add("dragging");
        });

        li.addEventListener("dragend", () => {
            li.classList.remove("dragging");
            draggedTodo = null;
        });

        li.addEventListener("dragover", (e) => {
            e.preventDefault(); // Sürüklemeye izin ver
            const draggingItem = document.querySelector(".dragging");
            const siblings = [...list.querySelectorAll("li:not(.dragging)")];
            let nextSibling = siblings.find(sibling => {
                return e.clientY <= sibling.offsetTop + sibling.offsetHeight / 2;
            });
            list.insertBefore(draggingItem, nextSibling);
        });

        li.addEventListener("drop", () => {
            // Görsel sıralamayı veriye (array) aktar
            const newOrder = [];
            document.querySelectorAll('#todo-list li').forEach(item => {
                const itemText = item.querySelector('.todo-text').innerText;
                const found = todos.find(t => t.text === itemText);
                if (found) newOrder.push(found);
            });
            todos = newOrder;
            saveTodos();
        });

        // =====================================================
        // ELEMENTLER (Handle, Checkbox, Content...)
        // =====================================================
        const handle = document.createElement("span");
        handle.innerHTML = "☰";
        handle.className = "drag-handle";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = todo.completed;
        checkbox.addEventListener("change", () => {
            if (checkbox.checked) triggerSuccess();
            todo.completed = checkbox.checked;
            saveTodos();
            renderTodos();
        });

        const content = document.createElement("div");
        content.className = "todo-content";
        const text = document.createElement("span");
        text.className = "todo-text";
        text.textContent = todo.text;
        content.appendChild(text);

        if (todo.dueDate) {
            const dateSpan = document.createElement("span");
            dateSpan.className = "todo-date";
            dateSpan.textContent = formatDate(todo.dueDate);
            content.appendChild(dateSpan);
        }

        if (todo.completed) li.classList.add("completed");

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = translations[currentLang].delete;
        delBtn.addEventListener("click", () => {
            li.style.animation = "taskOut 0.3s ease forwards";
            setTimeout(() => { todos = todos.filter(t => t !== todo); saveTodos(); renderTodos(); }, 300);
        });

        li.append(handle, checkbox, content, delBtn);
        list.appendChild(li);
    });
}

// =====================================================
// VOICE RECOGNITION (SESLİ GÖREV) - GÜNCELLENMİŞ
// =====================================================

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
let isListening = false; // Dinleme durumunu takip eden anahtar

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    voiceBtn.addEventListener("click", () => {
        if (isListening) {
            // Zaten dinliyorsa: DURDUR
            recognition.stop();
        } else {
            // Dinlemiyorsa: BAŞLAT
            recognition.lang = currentLang === "tr" ? "tr-TR" : "en-US";
            recognition.start();
            voiceBtn.classList.add("listening");
            isListening = true;
            input.placeholder = currentLang === "tr" ? "Dinleniyor..." : "Listening...";
        }
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        stopUIMic();
    };

    recognition.onspeechend = () => {
        stopUIMic();
    };

    recognition.onend = () => {
        stopUIMic();
    };

    recognition.onerror = () => {
        stopUIMic();
        console.error("Speech recognition error");
    };
} else {
    if (voiceBtn) voiceBtn.style.display = "none";
}

// Mikrofonu ve UI'ı eski haline getiren yardımcı fonksiyon
function stopUIMic() {
    isListening = false;
    voiceBtn.classList.remove("listening");
    recognition.stop();
    input.placeholder = translations[currentLang].placeholder;
}
// =====================================================
// ACTIONS & INIT
// =====================================================

function addTodo(text, dueDate) {
  todos.unshift({ text, completed: false, dueDate: dueDate || null });
  saveTodos();
  renderTodos();
}

(function init() {
  const stored = localStorage.getItem("todos");
  if (stored) todos = JSON.parse(stored);
  
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "light") {
    document.body.classList.add("light");
    themeBtn.textContent = "🌙";
  } else {
    themeBtn.textContent = "☀️";
  }

  applyLanguage();
  setActiveFilterUI();
  renderTodos();

  window.addEventListener('load', () => {
    const splash = document.getElementById('splash-screen');
    if (splash) {
      setTimeout(() => {
        splash.classList.add('splash-hidden');
      }, 800);
    }
  });
})();

form.addEventListener("submit", e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addTodo(text, dateInput.value);
  input.value = "";
  dateInput.value = "";
});

filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    setActiveFilterUI();
    renderTodos();
  });
});

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  localStorage.setItem("theme", isLight ? "light" : "dark");
  themeBtn.textContent = isLight ? "🌙" : "☀️";
});

langBtn.addEventListener("click", () => {
  currentLang = currentLang === "en" ? "tr" : "en";
  localStorage.setItem("lang", currentLang);
  applyLanguage();
  renderTodos();
});

// =====================================================
// SUCCESS EFFECTS (CONFETTI & HAPTIC)
// =====================================================

function triggerSuccess() {
    // 1. Konfeti Patlatma
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6c6cff', '#5a5aff', '#ffffff', '#4CAF50']
    });

    // 2. Mobil Titreşim (Haptic Feedback)
    if ("vibrate" in navigator) {
        navigator.vibrate(50); // 50ms hafif bir titreşim
    }
} 
