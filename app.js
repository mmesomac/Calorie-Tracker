/* ============================================
   NutriFlow — Calorie Tracker Application Logic
   ============================================ */

(function () {
  'use strict';

  // ========== Constants ==========
  const STORAGE_KEYS = {
    ENTRIES: 'nutriflow_entries',
    SETTINGS: 'nutriflow_settings',
    WATER: 'nutriflow_water',
    STREAK: 'nutriflow_streak',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
    waterGoal: 8,
  };

  const QUICK_ADD_ITEMS = [
    { name: 'Banana', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, serving: '1 medium' },
    { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, serving: '100g' },
    { name: 'Rice (White)', calories: 206, protein: 4.3, carbs: 45, fat: 0.4, serving: '1 cup' },
    { name: 'Egg', calories: 78, protein: 6, carbs: 0.6, fat: 5, serving: '1 large' },
    { name: 'Apple', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, serving: '1 medium' },
    { name: 'Oatmeal', calories: 154, protein: 5, carbs: 27, fat: 2.6, serving: '1 cup' },
    { name: 'Greek Yogurt', calories: 100, protein: 17, carbs: 6, fat: 0.7, serving: '170g' },
    { name: 'Salmon', calories: 208, protein: 20, carbs: 0, fat: 13, serving: '100g' },
    { name: 'Avocado', calories: 240, protein: 3, carbs: 13, fat: 22, serving: '1 whole' },
    { name: 'Brown Rice', calories: 216, protein: 5, carbs: 45, fat: 1.8, serving: '1 cup' },
    { name: 'Almonds', calories: 164, protein: 6, carbs: 6, fat: 14, serving: '28g' },
    { name: 'Sweet Potato', calories: 103, protein: 2, carbs: 24, fat: 0.1, serving: '1 medium' },
  ];

  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // ========== State ==========
  let currentDate = new Date();
  let settings = {};
  let selectedMealType = 'breakfast';

  // ========== Utility Functions ==========
  function dateToKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isToday(date) {
    const today = new Date();
    return dateToKey(date) === dateToKey(today);
  }

  function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return dateToKey(date) === dateToKey(yesterday);
  }

  function formatDate(date) {
    return `${MONTHS_FULL[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function getDateLabel(date) {
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return DAYS[date.getDay()];
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
  }

  // ========== Storage ==========
  function loadFromStorage(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveToStorage(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('Storage error:', e);
    }
  }

  function loadSettings() {
    settings = { ...DEFAULT_SETTINGS, ...loadFromStorage(STORAGE_KEYS.SETTINGS, {}) };
  }

  function saveSettings() {
    saveToStorage(STORAGE_KEYS.SETTINGS, settings);
  }

  function getEntries() {
    return loadFromStorage(STORAGE_KEYS.ENTRIES, {});
  }

  function getDayEntries(dateKey) {
    const all = getEntries();
    return all[dateKey] || [];
  }

  function saveDayEntries(dateKey, entries) {
    const all = getEntries();
    if (entries.length === 0) {
      delete all[dateKey];
    } else {
      all[dateKey] = entries;
    }
    saveToStorage(STORAGE_KEYS.ENTRIES, all);
  }

  function getWaterData() {
    return loadFromStorage(STORAGE_KEYS.WATER, {});
  }

  function getWaterForDay(dateKey) {
    const all = getWaterData();
    return all[dateKey] || 0;
  }

  function saveWaterForDay(dateKey, count) {
    const all = getWaterData();
    all[dateKey] = count;
    saveToStorage(STORAGE_KEYS.WATER, all);
  }

  // ========== Streak Calculator ==========
  function calculateStreak() {
    const allEntries = getEntries();
    const today = new Date();
    let streak = 0;
    let checkDate = new Date(today);

    // If no entries today, start checking from yesterday
    if (!allEntries[dateToKey(checkDate)] || allEntries[dateToKey(checkDate)].length === 0) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const key = dateToKey(checkDate);
      if (allEntries[key] && allEntries[key].length > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  // ========== DOM Elements ==========
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ========== Toast Notification ==========
  function showToast(message, type = 'success') {
    const container = $('#toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  // ========== Confetti ==========
  function launchConfetti() {
    const canvas = $('#confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#00f5a0', '#00d9f5', '#a78bfa', '#fbbf24', '#f87171', '#22c55e'];

    for (let i = 0; i < 120; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 200,
        y: canvas.height / 2,
        vx: (Math.random() - 0.5) * 16,
        vy: Math.random() * -18 - 4,
        size: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 1,
      });
    }

    let frame;
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach((p) => {
        if (p.life <= 0) return;
        alive = true;
        p.x += p.vx;
        p.vy += 0.4;
        p.y += p.vy;
        p.rotation += p.rotSpeed;
        p.life -= 0.012;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });

      if (alive) {
        frame = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        cancelAnimationFrame(frame);
      }
    }

    animate();
  }

  // ========== Navigation ==========
  function switchView(viewId) {
    $$('.view').forEach((v) => v.classList.remove('active'));
    $$('.nav-item').forEach((n) => n.classList.remove('active'));

    const view = $(`#view-${viewId}`);
    const nav = $(`[data-view="${viewId}"]`);

    if (view) view.classList.add('active');
    if (nav) nav.classList.add('active');

    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
      $('#sidebar').classList.remove('open');
    }
  }

  // ========== Date Navigation ==========
  function navigateDate(direction) {
    currentDate.setDate(currentDate.getDate() + direction);
    updateAll();
  }

  function updateDateDisplay() {
    $('#date-label').textContent = getDateLabel(currentDate);
    $('#date-full').textContent = formatDate(currentDate);

    // Disable next button if viewing today or future
    const today = new Date();
    const isAtToday = dateToKey(currentDate) === dateToKey(today);
    $('#date-next').disabled = isAtToday;
    $('#date-next').style.opacity = isAtToday ? '0.3' : '1';
  }

  // ========== Summary Update ==========
  function updateSummary() {
    const dateKey = dateToKey(currentDate);
    const entries = getDayEntries(dateKey);

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    entries.forEach((e) => {
      totalCalories += e.calories || 0;
      totalProtein += e.protein || 0;
      totalCarbs += e.carbs || 0;
      totalFat += e.fat || 0;
    });

    const remaining = Math.max(0, settings.calorieGoal - totalCalories);
    const percent = Math.min(100, Math.round((totalCalories / settings.calorieGoal) * 100));

    // Animate number changes
    animateValue('#calories-consumed', totalCalories);
    animateValue('#calories-remaining', remaining);
    $('#calories-goal').textContent = settings.calorieGoal.toLocaleString();

    // Progress ring
    const circumference = 2 * Math.PI * 85;
    const offset = circumference - (percent / 100) * circumference;
    const ring = $('#ring-progress');
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = offset;
    $('#ring-percent').textContent = `${percent}%`;

    // Change ring color when over goal
    if (totalCalories > settings.calorieGoal) {
      ring.style.stroke = '#ef4444';
      ring.style.filter = 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.3))';
    } else {
      ring.style.stroke = 'url(#ring-gradient)';
      ring.style.filter = 'drop-shadow(0 0 8px rgba(0, 245, 160, 0.3))';
    }

    // Macros
    const proteinPercent = Math.min(100, (totalProtein / settings.proteinGoal) * 100);
    const carbsPercent = Math.min(100, (totalCarbs / settings.carbsGoal) * 100);
    const fatPercent = Math.min(100, (totalFat / settings.fatGoal) * 100);

    $('#protein-fill').style.width = `${proteinPercent}%`;
    $('#carbs-fill').style.width = `${carbsPercent}%`;
    $('#fat-fill').style.width = `${fatPercent}%`;

    $('#macro-protein').textContent = `${Math.round(totalProtein)}g / ${settings.proteinGoal}g`;
    $('#macro-carbs').textContent = `${Math.round(totalCarbs)}g / ${settings.carbsGoal}g`;
    $('#macro-fat').textContent = `${Math.round(totalFat)}g / ${settings.fatGoal}g`;

    // Check for goal completion celebration
    if (percent >= 100 && percent <= 110 && isToday(currentDate)) {
      const celebKey = `nutriflow_celebrated_${dateKey}`;
      if (!localStorage.getItem(celebKey)) {
        localStorage.setItem(celebKey, 'true');
        setTimeout(() => {
          launchConfetti();
          showToast('🎉 You reached your daily calorie goal!', 'success');
        }, 500);
      }
    }
  }

  function animateValue(selector, target) {
    const el = $(selector);
    const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
    if (current === target) return;

    const duration = 600;
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  // ========== Meal Rendering ==========
  function renderMeals() {
    const dateKey = dateToKey(currentDate);
    const entries = getDayEntries(dateKey);
    const meals = ['breakfast', 'lunch', 'dinner', 'snacks'];

    meals.forEach((meal) => {
      const container = $(`#${meal}-items`);
      const mealEntries = entries.filter((e) => e.meal === meal);
      const totalCal = mealEntries.reduce((sum, e) => sum + (e.calories || 0), 0);

      $(`#${meal}-calories`).textContent = totalCal.toLocaleString();

      if (mealEntries.length === 0) {
        container.innerHTML = `<div class="empty-meal"><p>No items logged yet</p></div>`;
        return;
      }

      container.innerHTML = mealEntries
        .map(
          (entry) => `
        <div class="food-item" data-id="${entry.id}">
          <div class="food-item-info">
            <span class="food-item-name">${escapeHtml(entry.name)}</span>
            ${entry.serving ? `<span class="food-item-serving">${escapeHtml(entry.serving)}</span>` : ''}
          </div>
          <div class="food-item-right">
            <span class="food-item-cal">${entry.calories} kcal</span>
            <button class="food-item-delete" data-delete-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      `
        )
        .join('');
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ========== Water Tracker ==========
  function renderWaterGlasses() {
    const container = $('#water-glasses');
    const dateKey = dateToKey(currentDate);
    const filledCount = getWaterForDay(dateKey);

    container.innerHTML = '';
    for (let i = 0; i < settings.waterGoal; i++) {
      const glass = document.createElement('button');
      glass.className = `water-glass ${i < filledCount ? 'filled' : ''}`;
      glass.dataset.index = i;
      glass.setAttribute('aria-label', `Glass ${i + 1}`);
      glass.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17 8l-1.41 10.58A2 2 0 0 1 13.6 20H10.4a2 2 0 0 1-1.99-1.42L7 8"/>
          <path d="M6 8h12"/>
        </svg>
      `;
      container.appendChild(glass);
    }

    $('#water-count').textContent = filledCount;
  }

  function handleWaterClick(index) {
    const dateKey = dateToKey(currentDate);
    const current = getWaterForDay(dateKey);

    // Toggle: if clicking the last filled glass, unfill it; otherwise fill up to clicked
    const newCount = index < current ? index : index + 1;
    saveWaterForDay(dateKey, newCount);
    renderWaterGlasses();

    if (newCount === settings.waterGoal) {
      showToast('💧 You hit your water goal!', 'success');
    }
  }

  // ========== Quick Add Chips ==========
  function renderQuickChips() {
    const container = $('#quick-chips');
    container.innerHTML = QUICK_ADD_ITEMS.map(
      (item) => `
      <button type="button" class="quick-chip" data-quick="${item.name}">
        ${item.name} · ${item.calories}
      </button>
    `
    ).join('');
  }

  // ========== Modal ==========
  function openModal(mealType) {
    selectedMealType = mealType || 'breakfast';
    $('#food-meal').value = selectedMealType;
    $('#modal-overlay').classList.add('open');
    setTimeout(() => $('#food-name').focus(), 300);
  }

  function closeModal() {
    $('#modal-overlay').classList.remove('open');
    $('#food-form').reset();
  }

  function addFoodEntry(data) {
    const dateKey = dateToKey(currentDate);
    const entries = getDayEntries(dateKey);

    const entry = {
      id: generateId(),
      name: data.name,
      meal: data.meal,
      calories: parseInt(data.calories) || 0,
      protein: parseFloat(data.protein) || 0,
      carbs: parseFloat(data.carbs) || 0,
      fat: parseFloat(data.fat) || 0,
      serving: data.serving || '',
      timestamp: Date.now(),
    };

    entries.push(entry);
    saveDayEntries(dateKey, entries);

    showToast(`Added ${entry.name} (${entry.calories} kcal)`, 'success');
    updateAll();
  }

  function deleteEntry(id) {
    const dateKey = dateToKey(currentDate);
    let entries = getDayEntries(dateKey);
    const entry = entries.find((e) => e.id === id);
    entries = entries.filter((e) => e.id !== id);
    saveDayEntries(dateKey, entries);

    if (entry) {
      showToast(`Removed ${entry.name}`, 'info');
    }
    updateAll();
  }

  // ========== History ==========
  function renderHistory() {
    renderBarChart();
    renderLogEntries();
  }

  function renderBarChart() {
    const chart = $('#bar-chart');
    const labels = $('#chart-labels');

    chart.innerHTML = '';
    labels.innerHTML = '';

    const today = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push(d);
    }

    const maxGoal = settings.calorieGoal;
    let maxCal = maxGoal;

    const dayData = days.map((d) => {
      const entries = getDayEntries(dateToKey(d));
      const total = entries.reduce((sum, e) => sum + (e.calories || 0), 0);
      if (total > maxCal) maxCal = total;
      return { date: d, total };
    });

    dayData.forEach(({ date, total }) => {
      const isCurrentDay = isToday(date);
      const height = maxCal > 0 ? Math.max(2, (total / maxCal) * 100) : 2;

      const wrapper = document.createElement('div');
      wrapper.className = 'bar-wrapper';

      const valueEl = document.createElement('span');
      valueEl.className = 'bar-value';
      valueEl.textContent = total > 0 ? total.toLocaleString() : '—';

      const bar = document.createElement('div');
      bar.className = `bar ${isCurrentDay ? 'today' : ''}`;
      bar.style.height = `${height}%`;

      if (total > settings.calorieGoal) {
        bar.style.background = 'linear-gradient(to top, #ef4444, #f87171)';
      }

      wrapper.appendChild(valueEl);
      wrapper.appendChild(bar);
      chart.appendChild(wrapper);

      const label = document.createElement('span');
      label.className = `chart-label ${isCurrentDay ? 'today' : ''}`;
      label.textContent = DAYS[date.getDay()];
      labels.appendChild(label);
    });
  }

  function renderLogEntries() {
    const container = $('#log-entries');
    const allEntries = getEntries();
    const sortedKeys = Object.keys(allEntries).sort().reverse();

    if (sortedKeys.length === 0) {
      container.innerHTML = `
        <div class="empty-history">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          <p>Start logging to see your history</p>
        </div>
      `;
      return;
    }

    container.innerHTML = sortedKeys
      .slice(0, 30)
      .map((key) => {
        const entries = allEntries[key];
        const total = entries.reduce((sum, e) => sum + (e.calories || 0), 0);
        const date = new Date(key + 'T00:00:00');
        const percent = Math.round((total / settings.calorieGoal) * 100);
        const over = total > settings.calorieGoal;

        return `
        <div class="log-entry" data-date="${key}">
          <div class="log-entry-left">
            <div class="log-date-badge">
              <span class="log-date-day">${date.getDate()}</span>
              <span class="log-date-month">${MONTHS[date.getMonth()]}</span>
            </div>
            <div class="log-info">
              <span class="log-date-full">${formatDate(date)}</span>
              <span class="log-items-count">${entries.length} item${entries.length !== 1 ? 's' : ''} logged</span>
            </div>
          </div>
          <div class="log-entry-right">
            <span class="log-calories">${total.toLocaleString()} kcal</span>
            <span class="log-progress ${over ? 'over' : 'under'}">${percent}% of goal</span>
          </div>
        </div>
      `;
      })
      .join('');
  }

  // ========== Settings ==========
  function loadSettingsUI() {
    $('#setting-goal').value = settings.calorieGoal;
    $('#setting-protein').value = settings.proteinGoal;
    $('#setting-carbs').value = settings.carbsGoal;
    $('#setting-fat').value = settings.fatGoal;
    $('#setting-water').value = settings.waterGoal;
  }

  function saveSettingsFromUI() {
    settings.calorieGoal = parseInt($('#setting-goal').value) || DEFAULT_SETTINGS.calorieGoal;
    settings.proteinGoal = parseInt($('#setting-protein').value) || DEFAULT_SETTINGS.proteinGoal;
    settings.carbsGoal = parseInt($('#setting-carbs').value) || DEFAULT_SETTINGS.carbsGoal;
    settings.fatGoal = parseInt($('#setting-fat').value) || DEFAULT_SETTINGS.fatGoal;
    settings.waterGoal = parseInt($('#setting-water').value) || DEFAULT_SETTINGS.waterGoal;

    saveSettings();
    updateAll();
    showToast('Settings saved successfully!', 'success');
  }

  function exportData() {
    const data = {
      settings,
      entries: getEntries(),
      water: getWaterData(),
      exportDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nutriflow-export-${dateToKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported successfully!', 'success');
  }

  function clearAllData() {
    if (!confirm('Are you sure you want to delete all data? This cannot be undone.')) return;
    if (!confirm('This will permanently remove all your food logs, water data, and settings. Continue?')) return;

    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));

    // Clear celebration flags
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('nutriflow_celebrated_')) {
        localStorage.removeItem(key);
      }
    });

    loadSettings();
    loadSettingsUI();
    updateAll();
    showToast('All data cleared', 'info');
  }

  // ========== Streak ==========
  function updateStreak() {
    const streak = calculateStreak();
    $('#streak-count').textContent = streak;
  }

  // ========== Master Update ==========
  function updateAll() {
    updateDateDisplay();
    updateSummary();
    renderMeals();
    renderWaterGlasses();
    renderHistory();
    updateStreak();
  }

  // ========== Event Listeners ==========
  function bindEvents() {
    // Navigation
    $$('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Mobile menu
    $('#menu-toggle').addEventListener('click', () => {
      $('#sidebar').classList.toggle('open');
    });

    // Close sidebar on overlay click (mobile)
    document.addEventListener('click', (e) => {
      if (
        window.innerWidth <= 768 &&
        $('#sidebar').classList.contains('open') &&
        !$('#sidebar').contains(e.target) &&
        e.target !== $('#menu-toggle') &&
        !$('#menu-toggle').contains(e.target)
      ) {
        $('#sidebar').classList.remove('open');
      }
    });

    // Date navigation
    $('#date-prev').addEventListener('click', () => navigateDate(-1));
    $('#date-next').addEventListener('click', () => navigateDate(1));

    // Modal
    $('#btn-open-modal').addEventListener('click', () => openModal('breakfast'));

    $$('.btn-add-meal').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.dataset.meal));
    });

    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-overlay').addEventListener('click', (e) => {
      if (e.target === $('#modal-overlay')) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Quick add chips
    $('#quick-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.quick-chip');
      if (!chip) return;

      const item = QUICK_ADD_ITEMS.find((i) => i.name === chip.dataset.quick);
      if (!item) return;

      $('#food-name').value = item.name;
      $('#food-calories').value = item.calories;
      $('#food-protein').value = item.protein;
      $('#food-carbs').value = item.carbs;
      $('#food-fat').value = item.fat;
      $('#food-serving').value = item.serving;
    });

    // Form submission
    $('#food-form').addEventListener('submit', (e) => {
      e.preventDefault();

      const data = {
        name: $('#food-name').value.trim(),
        meal: $('#food-meal').value,
        calories: $('#food-calories').value,
        protein: $('#food-protein').value,
        carbs: $('#food-carbs').value,
        fat: $('#food-fat').value,
        serving: $('#food-serving').value.trim(),
      };

      if (!data.name || !data.calories) {
        showToast('Please enter a food name and calories', 'error');
        return;
      }

      addFoodEntry(data);
      closeModal();
    });

    // Delete food item (event delegation)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.food-item-delete');
      if (!btn) return;
      deleteEntry(btn.dataset.deleteId);
    });

    // Water glasses (event delegation)
    $('#water-glasses').addEventListener('click', (e) => {
      const glass = e.target.closest('.water-glass');
      if (!glass) return;
      handleWaterClick(parseInt(glass.dataset.index));
    });

    // History log entry click → navigate to that date
    $('#log-entries').addEventListener('click', (e) => {
      const entry = e.target.closest('.log-entry');
      if (!entry) return;
      const dateStr = entry.dataset.date;
      currentDate = new Date(dateStr + 'T00:00:00');
      switchView('dashboard');
      updateAll();
    });

    // Settings
    $('#btn-save-settings').addEventListener('click', saveSettingsFromUI);
    $('#btn-export').addEventListener('click', exportData);
    $('#btn-clear-data').addEventListener('click', clearAllData);

    // Keyboard shortcut: Ctrl+N to add food
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        openModal('breakfast');
      }
    });
  }

  // ========== Initialization ==========
  function init() {
    loadSettings();
    loadSettingsUI();
    renderQuickChips();
    updateAll();
    bindEvents();

    // Entrance animation
    document.body.style.opacity = '0';
    requestAnimationFrame(() => {
      document.body.style.transition = 'opacity 0.6s ease';
      document.body.style.opacity = '1';
    });
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
