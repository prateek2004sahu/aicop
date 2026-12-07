document.addEventListener('DOMContentLoaded', () => {
  // Core Layout Elements
  const aicopAppLayout = document.getElementById('aicopAppLayout');
  const aicopSidebar = document.getElementById('aicopSidebar');
  const aicopSidebarBackdrop = document.getElementById('aicopSidebarBackdrop');
  const aicopSidebarToggleBtn = document.getElementById('aicopSidebarToggleBtn');
  const aicopMobileCloseBtn = document.getElementById('aicopMobileCloseBtn');

  // Navigation & Master Accordion
  const aicopNavLinks = document.querySelectorAll('.aicop-shell-nav-link');
  const aicopNavNotificationsLink = document.getElementById('aicopNavNotificationsLink');
  const aicopMasterGroup = document.getElementById('aicopMasterGroup');
  const aicopMasterToggleBtn = document.getElementById('aicopMasterToggleBtn');

  // Workspace Heading Elements
  const aicopCurrentPageLabel = document.getElementById('aicopCurrentPageLabel');
  const aicopStageHeading = document.getElementById('aicopStageHeading');
  const aicopStageSummary = document.getElementById('aicopStageSummary');

  // Alerts Dropdown Elements
  const aicopAlertsToggleBtn = document.getElementById('aicopAlertsToggleBtn');
  const aicopAlertsPopover = document.getElementById('aicopAlertsPopover');
  const aicopAlertsFeed = document.getElementById('aicopAlertsFeed');
  const aicopAlertBadge = document.getElementById('aicopAlertBadge');
  const aicopUnreadPill = document.getElementById('aicopUnreadPill');
  const aicopOpenAllNotificationsBtn = document.getElementById('aicopOpenAllNotificationsBtn');

  // Profile Modal & Logout Elements
  const aicopProfileAvatarBtn = document.getElementById('aicopProfileAvatarBtn');
  const aicopProfileModal = document.getElementById('aicopProfileModal');
  const aicopCloseProfileModalBtn = document.getElementById('aicopCloseProfileModalBtn');
  const aicopLogoutBtn = document.getElementById('aicopLogoutBtn');

  // Recent 4 Notifications Data
  const aicopRecentAlerts = [
    {
      id: 101,
      title: 'High-Priority Incident #INC-904',
      desc: 'Suspect vehicle flagged near Jubilee Hills Checkpost.',
      time: '2 mins ago',
      category: 'urgent',
      unread: true
    },
    {
      id: 102,
      title: 'Patrol Shift Check-In',
      desc: '14 officers checked in for West Zone Night Beat.',
      time: '16 mins ago',
      category: 'live',
      unread: true
    },
    {
      id: 103,
      title: 'Citizen Petition #PT-221',
      desc: 'New petition assigned to Jubilee Hills Police Station.',
      time: '42 mins ago',
      category: 'info',
      unread: true
    },
    {
      id: 104,
      title: 'Landmark Verification Pending',
      desc: 'Sector 4 commercial beat scan overdue by 15 mins.',
      time: '1 hr ago',
      category: 'warning',
      unread: true
    }
  ];

  // ================= SIDEBAR TOGGLE (OPEN BY DEFAULT) =================
  function isMobileViewport() {
    return window.innerWidth <= 992;
  }

  aicopSidebarToggleBtn.addEventListener('click', () => {
    if (isMobileViewport()) {
      aicopSidebar.classList.toggle('aicop-shell-mobile-open');
      aicopSidebarBackdrop.classList.toggle('aicop-shell-is-visible');
    } else {
      aicopAppLayout.classList.toggle('aicop-shell-sidebar-collapsed');
    }
  });

  function closeMobileSidebar() {
    aicopSidebar.classList.remove('aicop-shell-mobile-open');
    aicopSidebarBackdrop.classList.remove('aicop-shell-is-visible');
  }

  aicopMobileCloseBtn.addEventListener('click', closeMobileSidebar);
  aicopSidebarBackdrop.addEventListener('click', closeMobileSidebar);

  // ================= MASTER ACCORDION (CLOSED BY DEFAULT) =================
  aicopMasterToggleBtn.addEventListener('click', () => {
    const isOpen = aicopMasterGroup.classList.toggle('aicop-shell-is-open');
    aicopMasterToggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  // ================= ACTIVE LINK & PAGE NAVIGATION =================
  function switchAicopPage(pageName, clickedLink = null, alertContext = null) {
    aicopCurrentPageLabel.textContent = pageName;
    aicopStageHeading.textContent = pageName;

    if (alertContext) {
      aicopStageSummary.innerHTML = `
        Opened <strong>Communication and Notification</strong> directly from alert:
        <strong>"${alertContext.title}"</strong> — ${alertContext.desc} (${alertContext.time}).
      `;
    } else {
      aicopStageSummary.textContent = `Active module: ${pageName}.`;
    }

    // Remove active gradient highlight from all sidebar links, apply to selected
    aicopNavLinks.forEach((link) => link.classList.remove('aicop-shell-is-active'));

    const targetLink =
      clickedLink ||
      Array.from(aicopNavLinks).find((link) => link.dataset.aicopPage === pageName);

    if (targetLink) {
      targetLink.classList.add('aicop-shell-is-active');
      // If a Master sub-item is selected, ensure Master stays open
      if (targetLink.classList.contains('aicop-shell-sub-link')) {
        aicopMasterGroup.classList.add('aicop-shell-is-open');
        aicopMasterToggleBtn.setAttribute('aria-expanded', 'true');
      }
    }

    closeMobileSidebar();
    aicopAlertsPopover.classList.remove('aicop-shell-is-open');
    aicopAlertsToggleBtn.setAttribute('aria-expanded', 'false');
  }

  aicopNavLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchAicopPage(link.dataset.aicopPage, link);
    });
  });

  // ================= ALERTS POPOVER & BADGE =================
  function getAlertSvg(category) {
    if (category === 'urgent') {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    }
    if (category === 'live') {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>`;
    }
    if (category === 'warning') {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  }

  function refreshAlertsUi() {
    const unreadTotal = aicopRecentAlerts.filter((item) => item.unread).length;
    aicopAlertBadge.textContent = unreadTotal;
    aicopUnreadPill.textContent = unreadTotal > 0 ? `${unreadTotal} New` : 'All Read';
    aicopAlertBadge.classList.toggle('aicop-shell-hidden', unreadTotal === 0);

    aicopAlertsFeed.innerHTML = '';
    aicopRecentAlerts.slice(0, 4).forEach((alert) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `aicop-shell-alert-row ${alert.unread ? 'aicop-shell-unread' : ''}`;
      btn.innerHTML = `
        <div class="aicop-shell-alert-icon ${alert.category}">
          ${getAlertSvg(alert.category)}
        </div>
        <div class="aicop-shell-alert-content">
          <div class="aicop-shell-alert-title">
            <span>${alert.title}</span>
            ${alert.unread ? '<span class="aicop-shell-unread-dot"></span>' : ''}
          </div>
          <p class="aicop-shell-alert-desc">${alert.desc}</p>
          <span class="aicop-shell-alert-time">${alert.time}</span>
        </div>
      `;

      btn.addEventListener('click', () => {
        alert.unread = false;
        refreshAlertsUi();
        switchAicopPage('Communication and Notification', aicopNavNotificationsLink, alert);
      });

      aicopAlertsFeed.appendChild(btn);
    });
  }

  aicopAlertsToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = aicopAlertsPopover.classList.toggle('aicop-shell-is-open');
    aicopAlertsToggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  aicopOpenAllNotificationsBtn.addEventListener('click', () => {
    switchAicopPage('Communication and Notification', aicopNavNotificationsLink);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#aicopAlertsBox')) {
      aicopAlertsPopover.classList.remove('aicop-shell-is-open');
      aicopAlertsToggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // ================= PROFILE POPUP MODAL & LOGOUT =================
  function openProfileModal() {
    aicopAlertsPopover.classList.remove('aicop-shell-is-open');
    aicopProfileModal.classList.add('aicop-shell-is-open');
  }

  function closeProfileModal() {
    aicopProfileModal.classList.remove('aicop-shell-is-open');
  }

  aicopProfileAvatarBtn.addEventListener('click', openProfileModal);
  aicopCloseProfileModalBtn.addEventListener('click', closeProfileModal);

  aicopProfileModal.addEventListener('click', (e) => {
    if (e.target === aicopProfileModal) {
      closeProfileModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aicopProfileModal.classList.contains('aicop-shell-is-open')) {
      closeProfileModal();
    }
  });

  aicopLogoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to sign out of AICOP?')) {
      aicopStageHeading.textContent = 'Signed Out';
      aicopStageSummary.textContent = 'Officer session ended. Redirecting to AICOP login...';
    }
  });

  // Initialize Alerts
  refreshAlertsUi();
});

(function initAicopDashboard() {
  const root = document.getElementById('aicopDashboardRoot');
  if (!root) return;

  const allBtn = document.getElementById('aicopDashAllBtn');
  const filterSelects = root.querySelectorAll('.aicop-dash-filter-select');
  const activeSummary = document.getElementById('aicopDashActiveSummary');
  const kpiCards = root.querySelectorAll('.aicop-dash-kpi-card');
  const mapZones = root.querySelectorAll('.aicop-dash-map-zone');
  const mapStatusBar = document.getElementById('aicopMapHoverStatus');

  const kpiEls = {
    totalIncidents: document.getElementById('kpiTotalIncidents'),
    unassigned: document.getElementById('kpiUnassigned'),
    assigned: document.getElementById('kpiAssigned'),
    inProgress: document.getElementById('kpiInProgress'),
    activeOps: document.getElementById('kpiActiveOps'),
    nominations: document.getElementById('kpiNominations'),
    resolved: document.getElementById('kpiResolved'),
    escalated: document.getElementById('kpiEscalated')
  };

  const baseMetrics = {
    totalIncidents: 2120,
    unassigned: 39,
    assigned: 1429,
    inProgress: 57,
    activeOps: 350,
    nominations: 291,
    resolved: 2,
    escalated: 8
  };

  function getActiveFilters() {
    const state = {};
    filterSelects.forEach((select) => {
      state[select.dataset.filterKey] = select.value;
    });
    return state;
  }

  function updateDashboardState() {
    const filters = getActiveFilters();
    let hasSpecificFilter = false;
    let factor = 1;

    filterSelects.forEach((select) => {
      const isSelected = select.value !== 'ALL';
      select.classList.toggle('aicop-dash-filter-selected', isSelected);
      if (isSelected) {
        hasSpecificFilter = true;
        factor *= 0.58;
      }
    });

    // Highlight "All" button only when no specific filter is active
    allBtn.classList.toggle('aicop-dash-filter-selected', !hasSpecificFilter);

    const scale = (num) => Math.max(1, Math.round(num * factor)).toLocaleString('en-US');

    kpiEls.totalIncidents.textContent = scale(baseMetrics.totalIncidents);
    kpiEls.unassigned.textContent = scale(baseMetrics.unassigned);
    kpiEls.assigned.textContent = scale(baseMetrics.assigned);
    kpiEls.inProgress.textContent = scale(baseMetrics.inProgress);
    kpiEls.activeOps.textContent = scale(baseMetrics.activeOps);
    kpiEls.nominations.textContent = scale(baseMetrics.nominations);
    kpiEls.resolved.textContent = scale(baseMetrics.resolved);
    kpiEls.escalated.textContent = scale(baseMetrics.escalated);

    document.getElementById('aicopDonutTotal').textContent = kpiEls.totalIncidents.textContent;
    document.getElementById('priorityTotalCases').textContent = kpiEls.totalIncidents.textContent;
    document.getElementById('stageNew').textContent = kpiEls.unassigned.textContent;
    document.getElementById('stageAssigned').textContent = kpiEls.assigned.textContent;
    document.getElementById('stageActiveOps').textContent = kpiEls.activeOps.textContent;
    document.getElementById('stageNominations').textContent = kpiEls.nominations.textContent;
    document.getElementById('stageResolved').textContent = kpiEls.resolved.textContent;
    document.getElementById('stageEscalated').textContent = kpiEls.escalated.textContent;

    // Update top scope summary text
    const activeLabels = Object.entries(filters)
      .filter(([, val]) => val !== 'ALL')
      .map(([key, val]) => (key === 'year' ? `Year ${val}` : val));

    activeSummary.textContent =
      activeLabels.length > 0 ? activeLabels.join(' • ') : 'All Jurisdictions • All Years';

    // Sync href on each KPI card so clicking redirects to incidents.html with applied filters
    kpiCards.forEach((card) => {
      const params = new URLSearchParams();
      params.set('status', card.dataset.incidentStatus);
      Object.entries(filters).forEach(([key, val]) => {
        if (val !== 'ALL') params.set(key, val);
      });
      card.href = `incidents.html?${params.toString()}`;
    });
  }

  // "All" button resets all dropdown filters
  allBtn.addEventListener('click', () => {
    filterSelects.forEach((select) => {
      select.value = 'ALL';
    });
    updateDashboardState();
  });

  filterSelects.forEach((select) => {
    select.addEventListener('change', updateDashboardState);
  });

  // Colored Map Hover & Click Drilldown to incidents.html
  mapZones.forEach((zone) => {
    zone.addEventListener('mouseenter', () => {
      const name = zone.dataset.zoneName;
      const level = zone.dataset.zoneLevel;
      const count = zone.dataset.zoneCount;
      mapStatusBar.innerHTML = `<strong>${name}</strong> — <span class="aicop-dash-mono">${count}</span> incidents reported (<strong>${level}</strong> intensity). Click to view incidents.`;
    });

    zone.addEventListener('click', () => {
      const params = new URLSearchParams();
      params.set('zone', zone.dataset.zoneName);
      params.set('intensity', zone.dataset.zoneLevel.toLowerCase());
      window.location.href = `incidents.html?${params.toString()}`;
    });
  });

  updateDashboardState();
})();



(function initAicopAgentsPage() {
  const root = document.getElementById('aicopAgentsPageRoot');
  if (!root) return;

  const jurisdictionTree = {
    Hyderabad: {
      'West Division': {
        'Jubilee Hills SD': {
          'Circle-01': ['Jubilee Hills PS', 'Film Nagar PS'],
          'Circle-02': ['Madhapur PS']
        },
        'Banjara Hills SD': {
          'Circle-03': ['Banjara Hills PS']
        }
      }
    },
    Rachakonda: {
      'East Division': {
        'Uppal SD': {
          'Circle-05': ['Uppal PS', 'Boduppal PS']
        }
      }
    }
  };

  let agentsList = [
    {
      id: 'AG-201',
      name: 'S. Venkata Krishna',
      phone: '9885340555',
      email: 'venkata.k@aicop.org',
      gender: 'Male',
      dob: '1997-05-11',
      address: 'Road No. 36, Jubilee Hills, Hyderabad',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-01',
      policeStation: 'Jubilee Hills PS',
      regDate: '30-11-2026',
      status: 'Active'
    },
    {
      id: 'AG-202',
      name: 'Mahipal Reddy',
      phone: '9398475526',
      email: 'mahipal.r@aicop.org',
      gender: 'Male',
      dob: '1996-08-24',
      address: 'Road No. 12, Banjara Hills, Hyderabad',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Banjara Hills SD',
      circle: 'Circle-03',
      policeStation: 'Banjara Hills PS',
      regDate: '30-11-2026',
      status: 'Active'
    },
    {
      id: 'AG-203',
      name: 'Bomma Reddy Madhavi Latha',
      phone: '9390957991',
      email: 'madhavi.l@aicop.org',
      gender: 'Female',
      dob: '1999-11-03',
      address: 'Main Road, Uppal, Hyderabad',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      regDate: '30-11-2026',
      status: 'Pending'
    },
    {
      id: 'AG-204',
      name: 'Karthik Varma',
      phone: '9849011221',
      email: 'karthik.v@aicop.org',
      gender: 'Male',
      dob: '1998-02-19',
      address: 'Madhapur Main Rd, Hyderabad',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-02',
      policeStation: 'Madhapur PS',
      regDate: '28-11-2026',
      status: 'Active'
    },
    {
      id: 'AG-205',
      name: 'Ananya Rao',
      phone: '9849022332',
      email: 'ananya.r@aicop.org',
      gender: 'Female',
      dob: '2000-01-15',
      address: 'Film Nagar Phase 1, Hyderabad',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-01',
      policeStation: 'Film Nagar PS',
      regDate: '25-11-2026',
      status: 'Inactive'
    },
    {
      id: 'AG-206',
      name: 'Mohammed Irfan',
      phone: '9849033443',
      email: 'irfan.m@aicop.org',
      gender: 'Male',
      dob: '1995-10-09',
      address: 'Boduppal Beat 2, Hyderabad',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Boduppal PS',
      regDate: '20-11-2026',
      status: 'Active'
    }
  ];

  // Header & Table Elements
  const totalBadge = document.getElementById('aicopAgtTotalBadge');
  const totalFilterBtn = document.getElementById('aicopAgtTotalFilterBtn');
  const totalBtnCount = document.getElementById('aicopAgtTotalBtnCount');
  const searchNameInput = document.getElementById('aicopAgtSearchByName');
  const tableBody = document.getElementById('aicopAgtListBody');
  const emptyBox = document.getElementById('aicopAgtEmptyBox');

  // Add / Edit Modal Elements
  const formModal = document.getElementById('aicopAgtFormModal');
  const formModalTitle = document.getElementById('aicopAgtFormModalTitle');
  const openAddBtn = document.getElementById('aicopAgtOpenAddBtn');
  const closeFormBtn = document.getElementById('aicopAgtCloseFormBtn');
  const cancelFormBtn = document.getElementById('aicopAgtCancelFormBtn');
  const agentForm = document.getElementById('aicopAgtForm');
  const editIdInput = document.getElementById('agtEditId');
  const submitBtn = document.getElementById('aicopAgtSubmitBtn');

  const distSel = document.getElementById('agtDistrict');
  const divSel = document.getElementById('agtDivision');
  const subSel = document.getElementById('agtSubDivision');
  const cirSel = document.getElementById('agtCircle');
  const stnSel = document.getElementById('agtPoliceStation');

  // Detail Modal Elements
  const detailModal = document.getElementById('aicopAgtDetailModal');
  const detailBody = document.getElementById('aicopAgtDetailBody');
  const closeDetailBtn = document.getElementById('aicopAgtCloseDetailBtn');
  const doneDetailBtn = document.getElementById('aicopAgtDoneDetailBtn');

  // Delete Modal Elements
  const deleteModal = document.getElementById('aicopAgtDeleteModal');
  const deleteText = document.getElementById('aicopAgtDeleteText');
  const closeDeleteBtn = document.getElementById('aicopAgtCloseDeleteBtn');
  const cancelDeleteBtn = document.getElementById('aicopAgtCancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('aicopAgtConfirmDeleteBtn');

  let agentToDeleteId = null;

  function populateModalJurisdiction(preset = null) {
    const districts = Object.keys(jurisdictionTree);
    distSel.innerHTML = districts.map((d) => `<option value="${d}">${d}</option>`).join('');
    if (preset?.district && districts.includes(preset.district)) {
      distSel.value = preset.district;
    }

    const divs = Object.keys(jurisdictionTree[distSel.value] || {});
    divSel.innerHTML = divs.map((dv) => `<option value="${dv}">${dv}</option>`).join('');
    if (preset?.division && divs.includes(preset.division)) {
      divSel.value = preset.division;
    }

    const subs = Object.keys(jurisdictionTree[distSel.value]?.[divSel.value] || {});
    subSel.innerHTML = subs.map((sb) => `<option value="${sb}">${sb}</option>`).join('');
    if (preset?.subDivision && subs.includes(preset.subDivision)) {
      subSel.value = preset.subDivision;
    }

    const cirs = Object.keys(jurisdictionTree[distSel.value]?.[divSel.value]?.[subSel.value] || {});
    cirSel.innerHTML = cirs.map((cr) => `<option value="${cr}">${cr}</option>`).join('');
    if (preset?.circle && cirs.includes(preset.circle)) {
      cirSel.value = preset.circle;
    }

    const stns = jurisdictionTree[distSel.value]?.[divSel.value]?.[subSel.value]?.[cirSel.value] || [];
    stnSel.innerHTML = stns.map((st) => `<option value="${st}">${st}</option>`).join('');
    if (preset?.policeStation && stns.includes(preset.policeStation)) {
      stnSel.value = preset.policeStation;
    }
  }

  distSel.addEventListener('change', () => populateModalJurisdiction({ district: distSel.value }));
  divSel.addEventListener('change', () => populateModalJurisdiction({ district: distSel.value, division: divSel.value }));
  subSel.addEventListener('change', () => populateModalJurisdiction({ district: distSel.value, division: divSel.value, subDivision: subSel.value }));
  cirSel.addEventListener('change', () => populateModalJurisdiction({ district: distSel.value, division: divSel.value, subDivision: subSel.value, circle: cirSel.value }));

  function openDetailPopup(agentId) {
    const ag = agentsList.find((item) => item.id === agentId);
    if (!ag) return;

    detailBody.innerHTML = `
      <div class="aicop-agt-detail-grid">
        <div class="aicop-agt-detail-cell"><span>Agent ID</span><strong class="aicop-agt-mono">${ag.id}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Status</span><strong>${ag.status}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Full Name</span><strong>${ag.name}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Mobile Number</span><strong class="aicop-agt-mono">${ag.phone}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Email Address</span><strong>${ag.email || '—'}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Gender &amp; DOB</span><strong>${ag.gender} • <span class="aicop-agt-mono">${ag.dob}</span></strong></div>
        <div class="aicop-agt-detail-cell aicop-agt-col-full"><span>Address</span><strong>${ag.address}</strong></div>
        <div class="aicop-agt-detail-cell"><span>District</span><strong>${ag.district}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Division</span><strong>${ag.division}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Sub-Division</span><strong>${ag.subDivision}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Circle</span><strong>${ag.circle}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Police Station</span><strong>${ag.policeStation}</strong></div>
        <div class="aicop-agt-detail-cell"><span>Registration Date</span><strong class="aicop-agt-mono">${ag.regDate}</strong></div>
      </div>
    `;

    detailModal.classList.add('aicop-agt-modal-visible');
  }

  function closeDetailPopup() {
    detailModal.classList.remove('aicop-agt-modal-visible');
  }

  function openAddPopup() {
    agentForm.reset();
    editIdInput.value = '';
    formModalTitle.textContent = 'Add Agent';
    submitBtn.textContent = 'Save Agent';
    populateModalJurisdiction();
    formModal.classList.add('aicop-agt-modal-visible');
  }

  function openEditPopup(agentId) {
    const ag = agentsList.find((item) => item.id === agentId);
    if (!ag) return;

    editIdInput.value = ag.id;
    formModalTitle.textContent = `Edit Agent (${ag.id})`;
    submitBtn.textContent = 'Update Agent';

    document.getElementById('agtFullName').value = ag.name;
    document.getElementById('agtMobile').value = ag.phone;
    document.getElementById('agtEmail').value = ag.email || '';
    document.getElementById('agtGender').value = ag.gender;
    document.getElementById('agtDob').value = ag.dob;
    document.getElementById('agtStatus').value = ag.status;
    document.getElementById('agtAddress').value = ag.address;

    populateModalJurisdiction(ag);
    formModal.classList.add('aicop-agt-modal-visible');
  }

  function closeFormPopup() {
    formModal.classList.remove('aicop-agt-modal-visible');
  }

  function openDeletePopup(agentId) {
    const ag = agentsList.find((item) => item.id === agentId);
    if (!ag) return;

    agentToDeleteId = agentId;
    deleteText.textContent = `Are you sure you want to delete "${ag.name}" (${ag.id})?`;
    deleteModal.classList.add('aicop-agt-modal-visible');
  }

  function closeDeletePopup() {
    agentToDeleteId = null;
    deleteModal.classList.remove('aicop-agt-modal-visible');
  }

  confirmDeleteBtn.addEventListener('click', () => {
    if (agentToDeleteId) {
      agentsList = agentsList.filter((item) => item.id !== agentToDeleteId);
      closeDeletePopup();
      renderAgentsTable();
    }
  });

  function renderAgentsTable() {
    const query = searchNameInput.value.trim().toLowerCase();
    const filtered = agentsList.filter((ag) => !query || ag.name.toLowerCase().includes(query));

    totalBadge.textContent = agentsList.length;
    totalBtnCount.textContent = agentsList.length;
    totalFilterBtn.classList.toggle('aicop-agt-is-active', query.length === 0);

    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      emptyBox.classList.remove('aicop-agt-hidden');
      return;
    }

    emptyBox.classList.add('aicop-agt-hidden');
    tableBody.innerHTML = filtered
      .map((ag, idx) => {
        const statusCls =
          ag.status === 'Active' ? 'st-active' : ag.status === 'Pending' ? 'st-pending' : 'st-inactive';
        return `
          <tr data-agent-id="${ag.id}">
            <td class="aicop-agt-mono">${idx + 1}</td>
            <td><span class="aicop-agt-id-pill aicop-agt-mono">${ag.id}</span></td>
            <td><strong>${ag.name}</strong></td>
            <td class="aicop-agt-mono">${ag.phone}</td>
            <td>${ag.policeStation}</td>
            <td class="aicop-agt-mono">${ag.regDate}</td>
            <td><span class="aicop-agt-status-pill ${statusCls}">${ag.status}</span></td>
            <td>
              <div class="aicop-agt-row-options">
                <button type="button" class="aicop-agt-row-btn is-details" data-agent-id="${ag.id}">Details</button>
                <button type="button" class="aicop-agt-row-btn is-edit" data-agent-id="${ag.id}">Edit</button>
                <button type="button" class="aicop-agt-row-btn is-delete" data-agent-id="${ag.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // Event Delegation on Table Rows & Row Buttons
  tableBody.addEventListener('click', (e) => {
    const detailsBtn = e.target.closest('.is-details');
    if (detailsBtn) {
      e.stopPropagation();
      openDetailPopup(detailsBtn.dataset.agentId);
      return;
    }

    const editBtn = e.target.closest('.is-edit');
    if (editBtn) {
      e.stopPropagation();
      openEditPopup(editBtn.dataset.agentId);
      return;
    }

    const deleteBtn = e.target.closest('.is-delete');
    if (deleteBtn) {
      e.stopPropagation();
      openDeletePopup(deleteBtn.dataset.agentId);
      return;
    }

    const row = e.target.closest('tr[data-agent-id]');
    if (row) {
      openDetailPopup(row.dataset.agentId);
    }
  });

  totalFilterBtn.addEventListener('click', () => {
    searchNameInput.value = '';
    renderAgentsTable();
  });

  searchNameInput.addEventListener('input', renderAgentsTable);

  openAddBtn.addEventListener('click', openAddPopup);
  closeFormBtn.addEventListener('click', closeFormPopup);
  cancelFormBtn.addEventListener('click', closeFormPopup);

  closeDetailBtn.addEventListener('click', closeDetailPopup);
  doneDetailBtn.addEventListener('click', closeDetailPopup);

  closeDeleteBtn.addEventListener('click', closeDeletePopup);
  cancelDeleteBtn.addEventListener('click', closeDeletePopup);

  [formModal, detailModal, deleteModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('aicop-agt-modal-visible');
      }
    });
  });

  agentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const editingId = editIdInput.value;

    const formData = {
      name: document.getElementById('agtFullName').value.trim(),
      phone: document.getElementById('agtMobile').value.trim(),
      email: document.getElementById('agtEmail').value.trim(),
      gender: document.getElementById('agtGender').value,
      dob: document.getElementById('agtDob').value,
      address: document.getElementById('agtAddress').value.trim(),
      district: distSel.value,
      division: divSel.value,
      subDivision: subSel.value,
      circle: cirSel.value,
      policeStation: stnSel.value,
      status: document.getElementById('agtStatus').value
    };

    if (editingId) {
      agentsList = agentsList.map((item) =>
        item.id === editingId ? { ...item, ...formData } : item
      );
    } else {
      const today = new Date();
      const formattedDate = [
        String(today.getDate()).padStart(2, '0'),
        String(today.getMonth() + 1).padStart(2, '0'),
        today.getFullYear()
      ].join('-');

      agentsList.unshift({
        id: `AG-${201 + agentsList.length}`,
        regDate: formattedDate,
        ...formData
      });
    }

    closeFormPopup();
    renderAgentsTable();
  });

  renderAgentsTable();
})();


(function initAicopOfficersPage() {
  const root = document.getElementById('aicopOfficersPageRoot');
  if (!root) return;

  const jurisdictionMap = {
    Hyderabad: {
      'West Division': {
        'Jubilee Hills SD': {
          'Circle-01': ['Jubilee Hills PS', 'Film Nagar PS'],
          'Circle-02': ['Madhapur PS']
        },
        'Banjara Hills SD': {
          'Circle-03': ['Banjara Hills PS']
        }
      }
    },
    Rachakonda: {
      'East Division': {
        'Uppal SD': {
          'Circle-05': ['Uppal PS', 'Boduppal PS']
        }
      }
    }
  };

  let officers = [
    {
      id: 'OFC-101',
      name: 'R. Sharma',
      badgePis: 'PIS-88421',
      rank: 'Inspector',
      mobile: '9849040821',
      email: 'r.sharma@aicop.gov.in',
      photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=140&q=80',
      department: 'Law & Order',
      joiningDate: '2018-06-15',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-01',
      policeStation: 'Jubilee Hills PS',
      supervisor: 'ACP Jubilee Hills SD',
      username: 'r.sharma.jh',
      status: 'Active',
      createdDate: '2026-01-10',
      lastLogin: '2026-12-05 14:40',
      incidentsSubmitted: 94,
      operationsCreated: 38,
      completedOps: 32,
      pendingOps: 6,
      agentsManaged: 64
    },
    {
      id: 'OFC-102',
      name: 'K. Reddy',
      badgePis: 'PIS-90214',
      rank: 'SI',
      mobile: '9849051290',
      email: 'k.reddy@aicop.gov.in',
      photo: '',
      department: 'Law & Order',
      joiningDate: '2021-03-01',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Banjara Hills SD',
      circle: 'Circle-03',
      policeStation: 'Banjara Hills PS',
      supervisor: 'Inspector Banjara Hills PS',
      username: 'k.reddy.bh',
      status: 'Active',
      createdDate: '2026-02-04',
      lastLogin: '2026-12-05 11:15',
      incidentsSubmitted: 71,
      operationsCreated: 22,
      completedOps: 19,
      pendingOps: 3,
      agentsManaged: 42
    },
    {
      id: 'OFC-103',
      name: 'M. Srinivas',
      badgePis: 'PIS-77109',
      rank: 'DSP',
      mobile: '9849067712',
      email: 'm.srinivas@aicop.gov.in',
      photo: '',
      department: 'Law & Order',
      joiningDate: '2015-11-20',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      supervisor: 'Addl. SP East Division',
      username: 'm.srinivas.up',
      status: 'Active',
      createdDate: '2026-01-22',
      lastLogin: '2026-12-04 19:50',
      incidentsSubmitted: 112,
      operationsCreated: 45,
      completedOps: 40,
      pendingOps: 5,
      agentsManaged: 88
    },
    {
      id: 'OFC-104',
      name: 'P. Kavitha',
      badgePis: 'PIS-94501',
      rank: 'ASI',
      mobile: '9849073318',
      email: 'p.kavitha@aicop.gov.in',
      photo: '',
      department: 'Traffic & Patrol',
      joiningDate: '2022-08-12',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-02',
      policeStation: 'Madhapur PS',
      supervisor: 'SI Madhapur PS',
      username: 'p.kavitha.md',
      status: 'Inactive',
      createdDate: '2026-04-19',
      lastLogin: '2026-11-28 09:05',
      incidentsSubmitted: 39,
      operationsCreated: 11,
      completedOps: 9,
      pendingOps: 2,
      agentsManaged: 24
    },
    {
      id: 'OFC-105',
      name: 'V. Naik',
      badgePis: 'PIS-96112',
      rank: 'Head Constable',
      mobile: '9849084429',
      email: 'v.naik@aicop.gov.in',
      photo: '',
      department: 'Law & Order',
      joiningDate: '2020-01-08',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Boduppal PS',
      supervisor: 'SI Boduppal PS',
      username: 'v.naik.bd',
      status: 'Active',
      createdDate: '2026-05-11',
      lastLogin: '2026-12-05 08:30',
      incidentsSubmitted: 53,
      operationsCreated: 15,
      completedOps: 14,
      pendingOps: 1,
      agentsManaged: 31
    }
  ];

  // Elements
  const totalBadge = document.getElementById('aicopOfcTotalBadge');
  const searchInput = document.getElementById('aicopOfcSearchInput');
  const tableBody = document.getElementById('aicopOfcTableBody');
  const emptyBox = document.getElementById('aicopOfcEmptyBox');

  const formModal = document.getElementById('aicopOfcFormModal');
  const formTitle = document.getElementById('aicopOfcFormTitle');
  const openAddBtn = document.getElementById('aicopOfcOpenAddBtn');
  const closeFormBtn = document.getElementById('aicopOfcCloseFormBtn');
  const cancelFormBtn = document.getElementById('aicopOfcCancelFormBtn');
  const ofcForm = document.getElementById('aicopOfcForm');
  const editIdInput = document.getElementById('ofcEditId');

  const distSel = document.getElementById('ofcDistrict');
  const divSel = document.getElementById('ofcDivision');
  const subSel = document.getElementById('ofcSubDivision');
  const cirSel = document.getElementById('ofcCircle');
  const stnSel = document.getElementById('ofcStation');

  const detailModal = document.getElementById('aicopOfcDetailModal');
  const detailBody = document.getElementById('aicopOfcDetailBody');
  const detailActions = document.getElementById('aicopOfcDetailActions');
  const closeDetailBtn = document.getElementById('aicopOfcCloseDetailBtn');
  const doneDetailBtn = document.getElementById('aicopOfcDoneDetailBtn');

  const deleteModal = document.getElementById('aicopOfcDeleteModal');
  const deleteCopy = document.getElementById('aicopOfcDeleteCopy');
  const closeDeleteBtn = document.getElementById('aicopOfcCloseDeleteBtn');
  const cancelDeleteBtn = document.getElementById('aicopOfcCancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('aicopOfcConfirmDeleteBtn');

  let deleteOfficerId = null;

  function syncFormJurisdiction(preset = null) {
    const districts = Object.keys(jurisdictionMap);
    distSel.innerHTML = districts.map((d) => `<option value="${d}">${d}</option>`).join('');
    if (preset?.district && districts.includes(preset.district)) distSel.value = preset.district;

    const divs = Object.keys(jurisdictionMap[distSel.value] || {});
    divSel.innerHTML = divs.map((dv) => `<option value="${dv}">${dv}</option>`).join('');
    if (preset?.division && divs.includes(preset.division)) divSel.value = preset.division;

    const subs = Object.keys(jurisdictionMap[distSel.value]?.[divSel.value] || {});
    subSel.innerHTML = subs.map((sb) => `<option value="${sb}">${sb}</option>`).join('');
    if (preset?.subDivision && subs.includes(preset.subDivision)) subSel.value = preset.subDivision;

    const cirs = Object.keys(jurisdictionMap[distSel.value]?.[divSel.value]?.[subSel.value] || {});
    cirSel.innerHTML = cirs.map((cr) => `<option value="${cr}">${cr}</option>`).join('');
    if (preset?.circle && cirs.includes(preset.circle)) cirSel.value = preset.circle;

    const stns = jurisdictionMap[distSel.value]?.[divSel.value]?.[subSel.value]?.[cirSel.value] || [];
    stnSel.innerHTML = stns.map((st) => `<option value="${st}">${st}</option>`).join('');
    if (preset?.policeStation && stns.includes(preset.policeStation)) stnSel.value = preset.policeStation;
  }

  distSel.addEventListener('change', () => syncFormJurisdiction({ district: distSel.value }));
  divSel.addEventListener('change', () => syncFormJurisdiction({ district: distSel.value, division: divSel.value }));
  subSel.addEventListener('change', () => syncFormJurisdiction({ district: distSel.value, division: divSel.value, subDivision: subSel.value }));
  cirSel.addEventListener('change', () => syncFormJurisdiction({ district: distSel.value, division: divSel.value, subDivision: subSel.value, circle: cirSel.value }));

  function openDetailModal(officerId) {
    const ofc = officers.find((o) => o.id === officerId);
    if (!ofc) return;

    const fallbackAvatar =
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=140&q=80';

    detailBody.innerHTML = `
      <div class="aicop-ofc-detail-profile-top">
        <img src="${ofc.photo || fallbackAvatar}" alt="${ofc.name}" class="aicop-ofc-detail-avatar" />
        <div>
          <h3>${ofc.name}</h3>
          <p class="aicop-ofc-mono">${ofc.rank} • ${ofc.badgePis} • ${ofc.id}</p>
        </div>
      </div>

      <div class="aicop-ofc-sec-title">Personal &amp; Contact Information</div>
      <div class="aicop-ofc-info-grid">
        <div class="aicop-ofc-info-box"><span>Full Name</span><strong>${ofc.name}</strong></div>
        <div class="aicop-ofc-info-box"><span>Officer ID</span><strong class="aicop-ofc-mono">${ofc.id}</strong></div>
        <div class="aicop-ofc-info-box"><span>Badge / PIS Number</span><strong class="aicop-ofc-mono">${ofc.badgePis}</strong></div>
        <div class="aicop-ofc-info-box"><span>Rank / Designation</span><strong>${ofc.rank}</strong></div>
        <div class="aicop-ofc-info-box"><span>Mobile Number</span><strong class="aicop-ofc-mono">${ofc.mobile}</strong></div>
        <div class="aicop-ofc-info-box"><span>Email Address</span><strong>${ofc.email}</strong></div>
      </div>

      <div class="aicop-ofc-sec-title">Professional &amp; Jurisdiction Information</div>
      <div class="aicop-ofc-info-grid">
        <div class="aicop-ofc-info-box"><span>Department</span><strong>${ofc.department}</strong></div>
        <div class="aicop-ofc-info-box"><span>Date of Joining</span><strong class="aicop-ofc-mono">${ofc.joiningDate || '—'}</strong></div>
        <div class="aicop-ofc-info-box"><span>Assigned District</span><strong>${ofc.district}</strong></div>
        <div class="aicop-ofc-info-box"><span>Division</span><strong>${ofc.division}</strong></div>
        <div class="aicop-ofc-info-box"><span>Sub-Division</span><strong>${ofc.subDivision}</strong></div>
        <div class="aicop-ofc-info-box"><span>Circle</span><strong>${ofc.circle}</strong></div>
        <div class="aicop-ofc-info-box"><span>Police Station</span><strong>${ofc.policeStation}</strong></div>
        <div class="aicop-ofc-info-box"><span>Reporting Officer / Supervisor</span><strong>${ofc.supervisor}</strong></div>
      </div>

      <div class="aicop-ofc-sec-title">Account Information</div>
      <div class="aicop-ofc-info-grid">
        <div class="aicop-ofc-info-box"><span>Username</span><strong class="aicop-ofc-mono">${ofc.username}</strong></div>
        <div class="aicop-ofc-info-box"><span>Account Status</span><strong>${ofc.status}</strong></div>
        <div class="aicop-ofc-info-box"><span>Account Created Date</span><strong class="aicop-ofc-mono">${ofc.createdDate}</strong></div>
        <div class="aicop-ofc-info-box"><span>Last Login</span><strong class="aicop-ofc-mono">${ofc.lastLogin}</strong></div>
      </div>

      <div class="aicop-ofc-sec-title">Activity Overview</div>
      <div class="aicop-ofc-info-grid">
        <div class="aicop-ofc-info-box"><span>Total Incidents Submitted</span><strong class="aicop-ofc-mono">${ofc.incidentsSubmitted}</strong></div>
        <div class="aicop-ofc-info-box"><span>Total Operations Created</span><strong class="aicop-ofc-mono">${ofc.operationsCreated}</strong></div>
        <div class="aicop-ofc-info-box"><span>Completed Operations</span><strong class="aicop-ofc-mono">${ofc.completedOps}</strong></div>
        <div class="aicop-ofc-info-box"><span>Pending Operations</span><strong class="aicop-ofc-mono">${ofc.pendingOps}</strong></div>
        <div class="aicop-ofc-info-box"><span>Total Agents Managed</span><strong class="aicop-ofc-mono">${ofc.agentsManaged}</strong></div>
      </div>
    `;

    const toggleText = ofc.status === 'Active' ? 'Deactivate Account' : 'Activate Account';
    detailActions.innerHTML = `
      <button type="button" class="aicop-ofc-btn-outline" id="ofcDetailToggleStatus">${toggleText}</button>
      <button type="button" class="aicop-ofc-btn-outline" id="ofcDetailResetPwd">Reset Password</button>
    `;

    document.getElementById('ofcDetailToggleStatus').onclick = () => {
      ofc.status = ofc.status === 'Active' ? 'Inactive' : 'Active';
      renderOfficersTable();
      openDetailModal(ofc.id);
    };

    document.getElementById('ofcDetailResetPwd').onclick = () => {
      alert(`Password reset link dispatched for ${ofc.name} (${ofc.username}).`);
    };

    detailModal.classList.add('aicop-ofc-open');
  }

  function openAddModal() {
    ofcForm.reset();
    editIdInput.value = '';
    formTitle.textContent = 'Add Officer';
    syncFormJurisdiction();
    formModal.classList.add('aicop-ofc-open');
  }

  function openEditModal(officerId) {
    const ofc = officers.find((o) => o.id === officerId);
    if (!ofc) return;

    editIdInput.value = ofc.id;
    formTitle.textContent = `Edit Officer (${ofc.id})`;
    document.getElementById('ofcFullName').value = ofc.name;
    document.getElementById('ofcBadgePis').value = ofc.badgePis;
    document.getElementById('ofcRank').value = ofc.rank;
    document.getElementById('ofcMobile').value = ofc.mobile;
    document.getElementById('ofcEmail').value = ofc.email;
    document.getElementById('ofcDepartment').value = ofc.department;
    document.getElementById('ofcJoiningDate').value = ofc.joiningDate || '';
    document.getElementById('ofcSupervisor').value = ofc.supervisor;
    document.getElementById('ofcUsername').value = ofc.username;
    document.getElementById('ofcStatus').value = ofc.status;
    document.getElementById('ofcPhotoUrl').value = ofc.photo || '';
    syncFormJurisdiction(ofc);
    formModal.classList.add('aicop-ofc-open');
  }

  function openDeleteModal(officerId) {
    const ofc = officers.find((o) => o.id === officerId);
    if (!ofc) return;
    deleteOfficerId = officerId;
    deleteCopy.textContent = `Delete officer "${ofc.name}" (${ofc.id})?`;
    deleteModal.classList.add('aicop-ofc-open');
  }

  function renderOfficersTable() {
    const q = searchInput.value.trim().toLowerCase();
    const list = officers.filter(
      (o) =>
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.rank.toLowerCase().includes(q)
    );

    totalBadge.textContent = officers.length;

    if (list.length === 0) {
      tableBody.innerHTML = '';
      emptyBox.classList.remove('aicop-ofc-hidden');
      return;
    }

    emptyBox.classList.add('aicop-ofc-hidden');
    tableBody.innerHTML = list
      .map((o) => {
        const stCls = o.status === 'Active' ? 'ofc-active' : 'ofc-inactive';
        return `
          <tr data-ofc-id="${o.id}">
            <td><span class="aicop-ofc-id-tag aicop-ofc-mono">${o.id}</span></td>
            <td><strong>${o.name}</strong></td>
            <td>${o.rank}</td>
            <td>${o.policeStation}</td>
            <td><span class="aicop-ofc-status ${stCls}">${o.status}</span></td>
            <td>
              <div class="aicop-ofc-row-btns">
                <button type="button" class="aicop-ofc-act view" data-ofc-id="${o.id}">View</button>
                <button type="button" class="aicop-ofc-act edit" data-ofc-id="${o.id}">Edit</button>
                <button type="button" class="aicop-ofc-act del" data-ofc-id="${o.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  tableBody.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('.aicop-ofc-act.view');
    if (viewBtn) {
      e.stopPropagation();
      openDetailModal(viewBtn.dataset.ofcId);
      return;
    }
    const editBtn = e.target.closest('.aicop-ofc-act.edit');
    if (editBtn) {
      e.stopPropagation();
      openEditModal(editBtn.dataset.ofcId);
      return;
    }
    const delBtn = e.target.closest('.aicop-ofc-act.del');
    if (delBtn) {
      e.stopPropagation();
      openDeleteModal(delBtn.dataset.ofcId);
      return;
    }
    const row = e.target.closest('tr[data-ofc-id]');
    if (row) openDetailModal(row.dataset.ofcId);
  });

  ofcForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const editingId = editIdInput.value;
    const data = {
      name: document.getElementById('ofcFullName').value.trim(),
      badgePis: document.getElementById('ofcBadgePis').value.trim(),
      rank: document.getElementById('ofcRank').value,
      mobile: document.getElementById('ofcMobile').value.trim(),
      email: document.getElementById('ofcEmail').value.trim(),
      department: document.getElementById('ofcDepartment').value.trim(),
      joiningDate: document.getElementById('ofcJoiningDate').value,
      supervisor: document.getElementById('ofcSupervisor').value.trim(),
      district: distSel.value,
      division: divSel.value,
      subDivision: subSel.value,
      circle: cirSel.value,
      policeStation: stnSel.value,
      username: document.getElementById('ofcUsername').value.trim(),
      status: document.getElementById('ofcStatus').value,
      photo: document.getElementById('ofcPhotoUrl').value.trim()
    };

    if (editingId) {
      officers = officers.map((o) => (o.id === editingId ? { ...o, ...data } : o));
    } else {
      officers.unshift({
        id: `OFC-${101 + officers.length}`,
        createdDate: new Date().toISOString().slice(0, 10),
        lastLogin: 'Just now',
        incidentsSubmitted: 0,
        operationsCreated: 0,
        completedOps: 0,
        pendingOps: 0,
        agentsManaged: 0,
        ...data
      });
    }

    formModal.classList.remove('aicop-ofc-open');
    renderOfficersTable();
  });

  confirmDeleteBtn.addEventListener('click', () => {
    if (deleteOfficerId) {
      officers = officers.filter((o) => o.id !== deleteOfficerId);
      deleteOfficerId = null;
    }
    deleteModal.classList.remove('aicop-ofc-open');
    renderOfficersTable();
  });

  searchInput.addEventListener('input', renderOfficersTable);
  openAddBtn.addEventListener('click', openAddModal);
  closeFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-ofc-open'));
  cancelFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-ofc-open'));
  closeDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-ofc-open'));
  doneDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-ofc-open'));
  closeDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-ofc-open'));
  cancelDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-ofc-open'));

  [formModal, detailModal, deleteModal].forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m) m.classList.remove('aicop-ofc-open');
    });
  });

  renderOfficersTable();
})();

(function initAicopIncidentManagement() {
  const root = document.getElementById('aicopIncidentMgmtRoot');
  if (!root) return;

  const geoHierarchy = {
    Hyderabad: {
      'West Division': {
        'Jubilee Hills SD': {
          'Circle-01': ['Jubilee Hills PS', 'Film Nagar PS'],
          'Circle-02': ['Madhapur PS']
        },
        'Banjara Hills SD': {
          'Circle-03': ['Banjara Hills PS']
        }
      }
    },
    Rachakonda: {
      'East Division': {
        'Uppal SD': {
          'Circle-05': ['Uppal PS', 'Boduppal PS']
        }
      }
    }
  };

  const jurisdictionOfficers = [
    'Inspector R. Sharma (Jubilee Hills PS)',
    'SI K. Reddy (Banjara Hills PS)',
    'DSP M. Srinivas (Uppal PS)',
    'ASI P. Kavitha (Madhapur PS)'
  ];

  const jurisdictionAgents = [
    'Karthik Varma (#AG-201)',
    'Ananya Rao (#AG-202)',
    'Mohammed Irfan (#AG-203)',
    'Sneha Nair (#AG-204)'
  ];

  const priorityRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };

  let incidents = [
    {
      id: 'INC-1250',
      title: 'Suspicious Vehicle Near Jubilee Hills Checkpost',
      category: 'Suspicious Activity',
      description: 'Unregistered sedan idling near main junction after midnight.',
      reporterName: 'Karthik Varma',
      reporterType: 'Agent',
      incidentDate: '2026-12-05',
      incidentTime: '01:15',
      reportedDate: '2026-12-05',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-01',
      policeStation: 'Jubilee Hills PS',
      exactLocation: 'Road No. 36 Checkpost',
      lat: '17.4326',
      lng: '78.4071',
      attachments: ['checkpost-photo.jpg', 'cctv-clip.mp4'],
      supportNote: 'ANPR camera #09 triggered',
      priority: 'High',
      status: 'Assigned',
      assignedType: 'Police Officer',
      assignedTo: ['Inspector R. Sharma (Jubilee Hills PS)'],
      history: [
        { actor: 'Karthik Varma (Agent)', action: 'Reported incident', timestamp: '2026-12-05 01:16' },
        { actor: 'Inspector R. Sharma', action: 'Assigned to Inspector R. Sharma (Police Officer)', timestamp: '2026-12-05 01:22' }
      ]
    },
    {
      id: 'INC-1249',
      title: 'Signal Failure & Peak-Hour Congestion',
      category: 'Traffic & Road Safety',
      description: 'Traffic light controller offline at Banjara Hills junction.',
      reporterName: 'SI K. Reddy',
      reporterType: 'Police Officer',
      incidentDate: '2026-12-05',
      incidentTime: '08:45',
      reportedDate: '2026-12-05',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Banjara Hills SD',
      circle: 'Circle-03',
      policeStation: 'Banjara Hills PS',
      exactLocation: 'KBR Park Main Junction',
      lat: '17.4156',
      lng: '78.4347',
      attachments: ['signal-status.pdf'],
      supportNote: 'Traffic wardens deployed',
      priority: 'Critical',
      status: 'In Progress',
      assignedType: 'Department',
      assignedTo: ['Traffic Wing'],
      history: [
        { actor: 'SI K. Reddy', action: 'Reported incident', timestamp: '2026-12-05 08:46' },
        { actor: 'Admin V. Rao', action: 'Assigned to Traffic Wing (Department)', timestamp: '2026-12-05 08:50' }
      ]
    },
    {
      id: 'INC-1248',
      title: 'Fallen Tree Blocking Inner Lane',
      category: 'Civic Hazard',
      description: 'Branch obstructing road lane after overnight wind.',
      reporterName: 'Ananya Rao',
      reporterType: 'Agent',
      incidentDate: '2026-12-04',
      incidentTime: '22:10',
      reportedDate: '2026-12-04',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      exactLocation: 'Uppal Ring Road Service Lane',
      lat: '',
      lng: '',
      attachments: ['lane-view.jpg'],
      supportNote: 'Informed municipal clearing team',
      priority: 'Medium',
      status: 'Pending',
      assignedType: 'None',
      assignedTo: [],
      history: [
        { actor: 'Ananya Rao (Agent)', action: 'Reported incident', timestamp: '2026-12-04 22:12' }
      ]
    },
    {
      id: 'INC-1247',
      title: 'Unauthorized Street Vendor Encroachment',
      category: 'Public Safety',
      description: 'Footpath blocked near bus bay during evening rush.',
      reporterName: 'Mohammed Irfan',
      reporterType: 'Agent',
      incidentDate: '2026-12-03',
      incidentTime: '18:05',
      reportedDate: '2026-12-03',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-02',
      policeStation: 'Madhapur PS',
      exactLocation: 'Madhapur Bus Stop',
      lat: '',
      lng: '',
      attachments: [],
      supportNote: '',
      priority: 'Low',
      status: 'Resolved',
      assignedType: 'Agent',
      assignedTo: ['Mohammed Irfan (#AG-203)'],
      history: [
        { actor: 'Mohammed Irfan (Agent)', action: 'Reported & cleared beat advisory', timestamp: '2026-12-03 18:40' }
      ]
    },
    {
      id: 'INC-1246',
      title: 'Emergency Medical Escort Request',
      category: 'Emergency Alert',
      description: 'Rapid corridor clearance requested for critical patient transit.',
      reporterName: 'DSP M. Srinivas',
      reporterType: 'Police Officer',
      incidentDate: '2026-12-02',
      incidentTime: '14:20',
      reportedDate: '2026-12-02',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      exactLocation: 'Nagole - Uppal Stretch',
      lat: '17.3984',
      lng: '78.5583',
      attachments: ['escort-log.pdf'],
      supportNote: 'Completed within 11 minutes',
      priority: 'Critical',
      status: 'Under Review',
      assignedType: 'Police Officer',
      assignedTo: ['DSP M. Srinivas (Uppal PS)'],
      history: [
        { actor: 'DSP M. Srinivas', action: 'Logged emergency escort record', timestamp: '2026-12-02 14:25' }
      ]
    }
  ];

  // Elements
  const toastEl = document.getElementById('aicopIncToast');
  const totalCountEl = document.getElementById('aicopIncTotalCount');
  const searchInput = document.getElementById('aicopIncSearch');
  const filterPriority = document.getElementById('aicopIncFilterPriority');
  const filterStatus = document.getElementById('aicopIncFilterStatus');
  const sortBySelect = document.getElementById('aicopIncSortBy');
  const tableBody = document.getElementById('aicopIncTableBody');
  const emptyState = document.getElementById('aicopIncEmptyState');
  const pageInfoEl = document.getElementById('aicopIncPageInfo');
  const prevBtn = document.getElementById('aicopIncPrevBtn');
  const nextBtn = document.getElementById('aicopIncNextBtn');

  // Form Modal Elements
  const formModal = document.getElementById('aicopIncFormModal');
  const formModalTitle = document.getElementById('aicopIncFormModalTitle');
  const submitFormBtn = document.getElementById('aicopIncSubmitFormBtn');
  const openCreateBtn = document.getElementById('aicopIncOpenCreateBtn');
  const closeFormBtn = document.getElementById('aicopIncCloseFormBtn');
  const cancelFormBtn = document.getElementById('aicopIncCancelFormBtn');
  const incForm = document.getElementById('aicopIncForm');
  const editIdInput = document.getElementById('incEditId');

  const distSel = document.getElementById('incDistrict');
  const divSel = document.getElementById('incDivision');
  const subSel = document.getElementById('incSubDivision');
  const cirSel = document.getElementById('incCircle');
  const stnSel = document.getElementById('incStation');

  const officerPicker = document.getElementById('incOfficerPicker');
  const agentPicker = document.getElementById('incAgentPicker');
  const deptPicker = document.getElementById('incDeptPicker');
  const officerSearch = document.getElementById('incOfficerSearch');
  const agentSearch = document.getElementById('incAgentSearch');
  const officerChecklist = document.getElementById('incOfficerChecklist');
  const agentChecklist = document.getElementById('incAgentChecklist');
  const deptSelect = document.getElementById('incDeptSelect');

  // Detail & Delete Modals
  const detailModal = document.getElementById('aicopIncDetailModal');
  const detailBody = document.getElementById('aicopIncDetailBody');
  const closeDetailBtn = document.getElementById('aicopIncCloseDetailBtn');
  const doneDetailBtn = document.getElementById('aicopIncDoneDetailBtn');

  const deleteModal = document.getElementById('aicopIncDeleteModal');
  const deleteMessage = document.getElementById('aicopIncDeleteMessage');
  const closeDeleteBtn = document.getElementById('aicopIncCloseDeleteBtn');
  const cancelDeleteBtn = document.getElementById('aicopIncCancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('aicopIncConfirmDeleteBtn');

  const pageSize = 5;
  let currentPage = 1;
  let deleteTargetId = null;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('aicop-inc-hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('aicop-inc-hidden');
    }, 3000);
  }

  function syncGeoDropdowns(preset = null) {
    const districts = Object.keys(geoHierarchy);
    distSel.innerHTML = districts.map((d) => `<option value="${d}">${d}</option>`).join('');
    if (preset?.district && districts.includes(preset.district)) distSel.value = preset.district;

    const divs = Object.keys(geoHierarchy[distSel.value] || {});
    divSel.innerHTML = divs.map((dv) => `<option value="${dv}">${dv}</option>`).join('');
    if (preset?.division && divs.includes(preset.division)) divSel.value = preset.division;

    const subs = Object.keys(geoHierarchy[distSel.value]?.[divSel.value] || {});
    subSel.innerHTML = subs.map((sb) => `<option value="${sb}">${sb}</option>`).join('');
    if (preset?.subDivision && subs.includes(preset.subDivision)) subSel.value = preset.subDivision;

    const cirs = Object.keys(geoHierarchy[distSel.value]?.[divSel.value]?.[subSel.value] || {});
    cirSel.innerHTML = cirs.map((cr) => `<option value="${cr}">${cr}</option>`).join('');
    if (preset?.circle && cirs.includes(preset.circle)) cirSel.value = preset.circle;

    const stns = geoHierarchy[distSel.value]?.[divSel.value]?.[subSel.value]?.[cirSel.value] || [];
    stnSel.innerHTML = stns.map((st) => `<option value="${st}">${st}</option>`).join('');
    if (preset?.policeStation && stns.includes(preset.policeStation)) stnSel.value = preset.policeStation;
  }

  distSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value }));
  divSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value }));
  subSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value, subDivision: subSel.value }));
  cirSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value, subDivision: subSel.value, circle: cirSel.value }));

  function renderChecklists(selectedValues = []) {
    const oQuery = officerSearch.value.trim().toLowerCase();
    officerChecklist.innerHTML = jurisdictionOfficers
      .filter((o) => !oQuery || o.toLowerCase().includes(oQuery))
      .map((o) => {
        const checked = selectedValues.includes(o) ? 'checked' : '';
        return `<label class="aicop-inc-check-row"><input type="checkbox" class="inc-off-cb" value="${o}" ${checked} /><span>${o}</span></label>`;
      })
      .join('');

    const aQuery = agentSearch.value.trim().toLowerCase();
    agentChecklist.innerHTML = jurisdictionAgents
      .filter((a) => !aQuery || a.toLowerCase().includes(aQuery))
      .map((a) => {
        const checked = selectedValues.includes(a) ? 'checked' : '';
        return `<label class="aicop-inc-check-row"><input type="checkbox" class="inc-agt-cb" value="${a}" ${checked} /><span>${a}</span></label>`;
      })
      .join('');
  }

  function updateAssignmentPickerVisibility() {
    const type = incForm.querySelector('input[name="incAssignType"]:checked').value;
    officerPicker.classList.toggle('aicop-inc-hidden', type !== 'Police Officer');
    agentPicker.classList.toggle('aicop-inc-hidden', type !== 'Agent');
    deptPicker.classList.toggle('aicop-inc-hidden', type !== 'Department');
  }

  incForm.querySelectorAll('input[name="incAssignType"]').forEach((r) => {
    r.addEventListener('change', updateAssignmentPickerVisibility);
  });
  officerSearch.addEventListener('input', () => renderChecklists(getSelectedFormAssignees()));
  agentSearch.addEventListener('input', () => renderChecklists(getSelectedFormAssignees()));

  function getSelectedFormAssignees() {
    const type = incForm.querySelector('input[name="incAssignType"]:checked').value;
    if (type === 'Police Officer') {
      return Array.from(officerChecklist.querySelectorAll('.inc-off-cb:checked')).map((el) => el.value);
    }
    if (type === 'Agent') {
      return Array.from(agentChecklist.querySelectorAll('.inc-agt-cb:checked')).map((el) => el.value);
    }
    if (type === 'Department') {
      return deptSelect.value ? [deptSelect.value] : [];
    }
    return [];
  }

  function collectAttachmentNames() {
    const names = [];
    ['incImages', 'incVideos', 'incDocs'].forEach((id) => {
      const files = document.getElementById(id).files;
      for (let i = 0; i < files.length; i += 1) {
        names.push(files[i].name);
      }
    });
    return names;
  }

  function openCreateModal() {
    incForm.reset();
    editIdInput.value = '';
    formModalTitle.textContent = 'Create Incident';
    submitFormBtn.textContent = 'Create Incident';
    document.getElementById('incDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('incTime').value = new Date().toTimeString().slice(0, 5);
    syncGeoDropdowns();
    renderChecklists([]);
    updateAssignmentPickerVisibility();
    formModal.classList.add('aicop-inc-open');
  }

  function openEditModal(incId) {
    const item = incidents.find((x) => x.id === incId);
    if (!item) return;

    incForm.reset();
    editIdInput.value = item.id;
    formModalTitle.textContent = `Edit Incident — ${item.id}`;
    submitFormBtn.textContent = 'Save Changes';

    document.getElementById('incTitle').value = item.title;
    document.getElementById('incCategory').value = item.category;
    document.getElementById('incPriority').value = item.priority;
    document.getElementById('incDate').value = item.incidentDate;
    document.getElementById('incTime').value = item.incidentTime;
    document.getElementById('incDescription').value = item.description;
    document.getElementById('incExactLocation').value = item.exactLocation;
    document.getElementById('incLat').value = item.lat || '';
    document.getElementById('incLng').value = item.lng || '';
    document.getElementById('incSupportNote').value = item.supportNote || '';

    syncGeoDropdowns(item);

    const radioType = item.assignedType === 'None' ? 'none' : item.assignedType;
    const radioEl = incForm.querySelector(`input[name="incAssignType"][value="${radioType}"]`);
    if (radioEl) radioEl.checked = true;
    deptSelect.value = item.assignedType === 'Department' && item.assignedTo[0] ? item.assignedTo[0] : '';
    renderChecklists(item.assignedTo || []);
    updateAssignmentPickerVisibility();

    formModal.classList.add('aicop-inc-open');
  }

  function openDetailModal(incId) {
    const item = incidents.find((x) => x.id === incId);
    if (!item) return;

    const assignDisplay =
      item.assignedTo && item.assignedTo.length > 0
        ? `${item.assignedType}: ${item.assignedTo.join(', ')}`
        : 'Unassigned';

    const filesHtml =
      item.attachments && item.attachments.length > 0
        ? item.attachments.map((f) => `<span class="aicop-inc-id-badge aicop-inc-mono">${f}</span>`).join(' ')
        : '<span>No files uploaded</span>';

    detailBody.innerHTML = `
      <div class="aicop-inc-detail-grid">
        <div class="aicop-inc-detail-box"><span>Incident ID</span><strong class="aicop-inc-mono">${item.id}</strong></div>
        <div class="aicop-inc-detail-box"><span>Status &amp; Priority</span><strong>${item.status} • ${item.priority}</strong></div>
        <div class="aicop-inc-detail-box aicop-inc-span-2"><span>Title &amp; Description</span><strong>${item.title}</strong><p style="font-size:0.8rem;color:#475569;margin-top:0.2rem;">${item.description}</p></div>
        <div class="aicop-inc-detail-box"><span>Reported By</span><strong>${item.reporterName} (${item.reporterType})</strong></div>
        <div class="aicop-inc-detail-box"><span>Occurrence / Reported</span><strong class="aicop-inc-mono">${item.incidentDate} ${item.incidentTime} / ${item.reportedDate}</strong></div>
        <div class="aicop-inc-detail-box aicop-inc-span-2"><span>Jurisdiction &amp; Location</span><strong>${item.district} → ${item.division} → ${item.subDivision} → ${item.circle} → ${item.policeStation} (${item.exactLocation})</strong></div>
        <div class="aicop-inc-detail-box aicop-inc-span-2"><span>Evidence &amp; Attachments</span><div style="margin-top:0.3rem;display:flex;flex-wrap:wrap;gap:0.35rem;">${filesHtml}</div><small style="display:block;margin-top:0.25rem;color:#475569;">${item.supportNote || ''}</small></div>
        <div class="aicop-inc-detail-box aicop-inc-span-2">
          <span>Current Assignment</span>
          <strong id="detailCurrentAssignee">${assignDisplay}</strong>
          <div class="aicop-inc-assign-manage-bar">
            <select id="detailQuickAssigneeSelect" class="aicop-inc-control">
              ${[...jurisdictionOfficers, ...jurisdictionAgents, 'Traffic Wing', 'Law & Order Patrol']
                .map((opt) => `<option value="${opt}">${opt}</option>`)
                .join('')}
            </select>
            <button type="button" class="aicop-inc-btn-sm" id="detailAddAssigneeBtn">Add / Reassign</button>
            <button type="button" class="aicop-inc-btn-sm" id="detailClearAssigneeBtn">Remove Assignment</button>
          </div>
        </div>
      </div>

      <div class="aicop-inc-section-tag">Assignment &amp; Review History</div>
      <ul class="aicop-inc-history-list">
        ${(item.history || [])
          .map((h) => `<li><strong>${h.actor}</strong> — ${h.action} <span class="aicop-inc-mono" style="float:right;color:#64748B;">${h.timestamp}</span></li>`)
          .join('')}
      </ul>
    `;

    document.getElementById('detailAddAssigneeBtn').onclick = () => {
      const chosen = document.getElementById('detailQuickAssigneeSelect').value;
      if (!item.assignedTo.includes(chosen)) {
        item.assignedTo.push(chosen);
      }
      item.status = 'Assigned';
      item.history.push({
        actor: 'Command Officer',
        action: `Assigned to ${chosen}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16)
      });
      renderIncidentsTable();
      openDetailModal(item.id);
      showToast(`Assigned ${item.id} to ${chosen}`);
    };

    document.getElementById('detailClearAssigneeBtn').onclick = () => {
      item.assignedTo = [];
      item.assignedType = 'None';
      item.status = 'Pending';
      item.history.push({
        actor: 'Command Officer',
        action: 'Removed assignment',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16)
      });
      renderIncidentsTable();
      openDetailModal(item.id);
      showToast(`Removed assignment from ${item.id}`);
    };

    detailModal.classList.add('aicop-inc-open');
  }

  function openDeleteModal(incId) {
    const item = incidents.find((x) => x.id === incId);
    if (!item) return;
    deleteTargetId = incId;
    deleteMessage.textContent = `Delete incident "${item.title}" (${item.id})?`;
    deleteModal.classList.add('aicop-inc-open');
  }

  confirmDeleteBtn.addEventListener('click', () => {
    if (deleteTargetId) {
      incidents = incidents.filter((x) => x.id !== deleteTargetId);
      showToast(`Deleted incident ${deleteTargetId}`);
      deleteTargetId = null;
    }
    deleteModal.classList.remove('aicop-inc-open');
    renderIncidentsTable();
  });

  incForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const editingId = editIdInput.value;
    const assignTypeRadio = incForm.querySelector('input[name="incAssignType"]:checked').value;
    const selectedAssignees = getSelectedFormAssignees();
    const uploadedFiles = collectAttachmentNames();
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const payload = {
      title: document.getElementById('incTitle').value.trim(),
      category: document.getElementById('incCategory').value,
      priority: document.getElementById('incPriority').value,
      incidentDate: document.getElementById('incDate').value,
      incidentTime: document.getElementById('incTime').value,
      description: document.getElementById('incDescription').value.trim(),
      district: distSel.value,
      division: divSel.value,
      subDivision: subSel.value,
      circle: cirSel.value,
      policeStation: stnSel.value,
      exactLocation: document.getElementById('incExactLocation').value.trim(),
      lat: document.getElementById('incLat').value.trim(),
      lng: document.getElementById('incLng').value.trim(),
      supportNote: document.getElementById('incSupportNote').value.trim(),
      assignedType: selectedAssignees.length > 0 ? assignTypeRadio : 'None',
      assignedTo: selectedAssignees
    };

    if (editingId) {
      incidents = incidents.map((item) => {
        if (item.id !== editingId) return item;
        const nextFiles = uploadedFiles.length > 0 ? uploadedFiles : item.attachments;
        return {
          ...item,
          ...payload,
          attachments: nextFiles,
          status: payload.assignedTo.length > 0 ? 'Assigned' : item.status,
          history: [...item.history, { actor: 'Command Officer', action: 'Updated incident details', timestamp: nowStamp }]
        };
      });
      showToast(`Incident ${editingId} updated`);
    } else {
      const nextId = `INC-${1251 + incidents.length}`;
      incidents.unshift({
        id: nextId,
        reporterName: 'Inspector R. Sharma',
        reporterType: 'Police Officer',
        reportedDate: new Date().toISOString().slice(0, 10),
        attachments: uploadedFiles,
        status: payload.assignedTo.length > 0 ? 'Assigned' : 'Pending',
        history: [{ actor: 'Inspector R. Sharma', action: 'Created incident record', timestamp: nowStamp }],
        ...payload
      });
      showToast(`Incident ${nextId} created`);
    }

    formModal.classList.remove('aicop-inc-open');
    renderIncidentsTable();
  });

  function getFilteredAndSorted() {
    const q = searchInput.value.trim().toLowerCase();
    const pFilter = filterPriority.value;
    const sFilter = filterStatus.value;
    const sortVal = sortBySelect.value;

    return incidents
      .filter((item) => {
        if (pFilter !== 'ALL' && item.priority !== pFilter) return false;
        if (sFilter !== 'ALL' && item.status !== sFilter) return false;
        if (q) {
          const assigneeStr = (item.assignedTo || []).join(', ').toLowerCase();
          const match =
            item.id.toLowerCase().includes(q) ||
            item.title.toLowerCase().includes(q) ||
            assigneeStr.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortVal === 'priority-desc') {
          return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        }
        if (sortVal === 'id-asc') {
          return a.id.localeCompare(b.id);
        }
        if (sortVal === 'status-asc') {
          return a.status.localeCompare(b.status);
        }
        return b.reportedDate.localeCompare(a.reportedDate);
      });
  }

  function renderIncidentsTable() {
    totalCountEl.textContent = incidents.length;
    const list = getFilteredAndSorted();
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * pageSize;
    const pageItems = list.slice(start, start + pageSize);

    pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;

    if (list.length === 0) {
      tableBody.innerHTML = '';
      emptyState.classList.remove('aicop-inc-hidden');
      return;
    }

    emptyState.classList.add('aicop-inc-hidden');
    tableBody.innerHTML = pageItems
      .map((item) => {
        const prioCls =
          item.priority === 'Critical'
            ? 'prio-critical'
            : item.priority === 'High'
            ? 'prio-high'
            : item.priority === 'Medium'
            ? 'prio-medium'
            : 'prio-low';

        const stCls =
          item.status === 'Resolved'
            ? 'st-resolved'
            : item.status === 'In Progress'
            ? 'st-progress'
            : item.status === 'Assigned'
            ? 'st-assigned'
            : item.status === 'Under Review'
            ? 'st-review'
            : 'st-pending';

        const assigneeText =
          item.assignedTo && item.assignedTo.length > 0 ? item.assignedTo.join(', ') : 'Unassigned';

        return `
          <tr data-inc-id="${item.id}">
            <td><span class="aicop-inc-id-badge aicop-inc-mono">${item.id}</span></td>
            <td><strong>${item.title}</strong></td>
            <td>${item.category}</td>
            <td><span class="aicop-inc-badge ${prioCls}">${item.priority}</span></td>
            <td><span class="aicop-inc-badge ${stCls}">${item.status}</span></td>
            <td>${assigneeText}</td>
            <td>
              <div class="aicop-inc-row-actions">
                <button type="button" class="aicop-inc-act-btn is-details" data-inc-id="${item.id}">Details</button>
                <button type="button" class="aicop-inc-act-btn is-edit" data-inc-id="${item.id}">Edit</button>
                <button type="button" class="aicop-inc-act-btn is-delete" data-inc-id="${item.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  tableBody.addEventListener('click', (e) => {
    const detBtn = e.target.closest('.aicop-inc-act-btn.is-details');
    if (detBtn) {
      e.stopPropagation();
      openDetailModal(detBtn.dataset.incId);
      return;
    }
    const editBtn = e.target.closest('.aicop-inc-act-btn.is-edit');
    if (editBtn) {
      e.stopPropagation();
      openEditModal(editBtn.dataset.incId);
      return;
    }
    const delBtn = e.target.closest('.aicop-inc-act-btn.is-delete');
    if (delBtn) {
      e.stopPropagation();
      openDeleteModal(delBtn.dataset.incId);
      return;
    }
    const row = e.target.closest('tr[data-inc-id]');
    if (row) openDetailModal(row.dataset.incId);
  });

  [searchInput, filterPriority, filterStatus, sortBySelect].forEach((el) => {
    el.addEventListener('input', () => {
      currentPage = 1;
      renderIncidentsTable();
    });
    el.addEventListener('change', () => {
      currentPage = 1;
      renderIncidentsTable();
    });
  });

  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderIncidentsTable();
    }
  });
  nextBtn.addEventListener('click', () => {
    currentPage += 1;
    renderIncidentsTable();
  });

  openCreateBtn.addEventListener('click', openCreateModal);
  closeFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-inc-open'));
  cancelFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-inc-open'));
  closeDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-inc-open'));
  doneDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-inc-open'));
  closeDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-inc-open'));
  cancelDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-inc-open'));

  [formModal, detailModal, deleteModal].forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m) m.classList.remove('aicop-inc-open');
    });
  });

  renderIncidentsTable();
})();









(function initAicopOperationsManagement() {
  const root = document.getElementById('aicopOperationsRoot');
  if (!root) return;

  const geoTree = {
    Hyderabad: {
      'West Division': {
        'Jubilee Hills SD': {
          'Circle-01': ['Jubilee Hills PS', 'Film Nagar PS'],
          'Circle-02': ['Madhapur PS']
        },
        'Banjara Hills SD': {
          'Circle-03': ['Banjara Hills PS']
        }
      }
    },
    Rachakonda: {
      'East Division': {
        'Uppal SD': {
          'Circle-05': ['Uppal PS', 'Boduppal PS']
        }
      }
    }
  };

  let operations = [
    {
      id: 'OP-301',
      name: 'Festival Traffic & Crowd Corridor',
      type: 'Crowd & Traffic Control',
      description: 'Coordinated lane management and pedestrian safety around Jubilee Hills.',
      objective: 'Zero bottlenecks and rapid emergency lane clearance.',
      createdBy: 'Inspector R. Sharma',
      createdDate: '2026-11-28',
      date: '2026-12-06',
      startTime: '17:00',
      endTime: '22:00',
      duration: '5 Hours',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-01',
      policeStation: 'Jubilee Hills PS',
      exactLocation: 'Road No. 36 & Peddamma Temple Junction',
      mapLocation: '17.4326° N, 78.4071° E',
      requiredAgents: 25,
      regDeadline: '2026-12-05',
      eligibility: 'Active verified agents in West Division',
      agentInstructions: 'Report 30 mins early with AICOP ID and reflective vest.',
      emergencyContact: 'Jubilee Hills SHO — +91 98490 40821',
      specialNotes: 'Coordinate with Traffic Wing patrol van #04',
      status: 'Ongoing',
      registrationPublished: true,
      rejectionComment: '',
      agents: [
        { id: 'AG-201', name: 'Karthik Varma', regStatus: 'Accepted', confirmed: true, attendance: 'Present' },
        { id: 'AG-202', name: 'Ananya Rao', regStatus: 'Accepted', confirmed: true, attendance: 'Present' },
        { id: 'AG-204', name: 'Sneha Nair', regStatus: 'Declined', confirmed: false, attendance: 'Absent' },
        { id: 'AG-205', name: 'Rahul Deshmukh', regStatus: 'No Response', confirmed: false, attendance: 'Absent' }
      ],
      messages: [
        { sender: 'Inspector R. Sharma', text: 'All confirmed agents assemble at Gate 1 by 16:30.', time: '14:10' }
      ],
      approvalHistory: [
        { actor: 'Inspector R. Sharma', action: 'Submitted for approval', time: '2026-11-28 11:00' },
        { actor: 'Addl. SP West Division', action: 'Approved operation', time: '2026-11-29 09:30' }
      ],
      report: null
    },
    {
      id: 'OP-302',
      name: 'Night Sector Community Vigilance',
      type: 'Night Vigilance Beat',
      description: 'Joint night patrol monitoring commercial hubs and ATMs.',
      objective: 'Prevent late-night thefts and verify street lighting.',
      createdBy: 'SI K. Reddy',
      createdDate: '2026-12-03',
      date: '2026-12-08',
      startTime: '22:00',
      endTime: '02:00',
      duration: '4 Hours',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Banjara Hills SD',
      circle: 'Circle-03',
      policeStation: 'Banjara Hills PS',
      exactLocation: 'Road No. 1 to Road No. 12 Commercial Stretch',
      mapLocation: '',
      requiredAgents: 18,
      regDeadline: '2026-12-07',
      eligibility: 'Verified night-beat volunteers',
      agentInstructions: 'Carry flashlight and keep mobile GPS check-in active.',
      emergencyContact: 'Banjara Hills Control — 100 / +91 98490 51290',
      specialNotes: '',
      status: 'Pending Approval',
      registrationPublished: false,
      rejectionComment: '',
      agents: [
        { id: 'AG-202', name: 'Ananya Rao', regStatus: 'No Response', confirmed: false, attendance: 'Absent' },
        { id: 'AG-206', name: 'Mohammed Irfan', regStatus: 'No Response', confirmed: false, attendance: 'Absent' }
      ],
      messages: [],
      approvalHistory: [
        { actor: 'SI K. Reddy', action: 'Submitted for Admin approval', time: '2026-12-03 16:45' }
      ],
      report: null
    },
    {
      id: 'OP-303',
      name: 'School Zone Road Safety Drive',
      type: 'Community Awareness',
      description: 'Morning school crossing assistance and helmet awareness.',
      objective: 'Safe student drop-off and zero wrong-side driving.',
      createdBy: 'DSP M. Srinivas',
      createdDate: '2026-12-01',
      date: '2026-12-09',
      startTime: '07:30',
      endTime: '10:30',
      duration: '3 Hours',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      exactLocation: 'Uppal X Roads & School Corridor',
      mapLocation: '',
      requiredAgents: 15,
      regDeadline: '2026-12-08',
      eligibility: 'All active Uppal PS agents',
      agentInstructions: 'Wear high-visibility vests.',
      emergencyContact: 'Uppal PS — +91 98490 67712',
      specialNotes: '',
      status: 'Approved',
      registrationPublished: true,
      rejectionComment: '',
      agents: [
        { id: 'AG-203', name: 'Mohammed Irfan', regStatus: 'Accepted', confirmed: true, attendance: 'Absent' },
        { id: 'AG-206', name: 'Divya Sri', regStatus: 'Accepted', confirmed: false, attendance: 'Absent' }
      ],
      messages: [
        { sender: 'DSP M. Srinivas', text: 'Registration open! Please confirm participation by Dec 8.', time: '10:00' }
      ],
      approvalHistory: [
        { actor: 'DSP M. Srinivas', action: 'Submitted operation', time: '2026-12-01 09:00' },
        { actor: 'Admin Rachakonda', action: 'Approved & opened registration', time: '2026-12-01 12:15' }
      ],
      report: null
    },
    {
      id: 'OP-304',
      name: 'Uppal Stadium Event Perimeter Check',
      type: 'Crowd & Traffic Control',
      description: 'Gate security and parking guidance around Uppal Stadium.',
      objective: 'Smooth entry/exit for 25,000 attendees.',
      createdBy: 'DSP M. Srinivas',
      createdDate: '2026-11-20',
      date: '2026-11-25',
      startTime: '14:00',
      endTime: '22:30',
      duration: '8.5 Hours',
      district: 'Rachakonda',
      division: 'East Division',
      subDivision: 'Uppal SD',
      circle: 'Circle-05',
      policeStation: 'Uppal PS',
      exactLocation: 'Uppal Municipal Stadium Gates 1–4',
      mapLocation: '',
      requiredAgents: 30,
      regDeadline: '2026-11-24',
      eligibility: 'Verified agents',
      agentInstructions: 'Gate duty roster issued at briefing.',
      emergencyContact: 'Uppal PS — +91 98490 67712',
      specialNotes: '',
      status: 'Completed',
      registrationPublished: true,
      rejectionComment: '',
      agents: [
        { id: 'AG-203', name: 'Mohammed Irfan', regStatus: 'Accepted', confirmed: true, attendance: 'Present' },
        { id: 'AG-206', name: 'Divya Sri', regStatus: 'Accepted', confirmed: true, attendance: 'Present' }
      ],
      messages: [],
      approvalHistory: [
        { actor: 'Admin Rachakonda', action: 'Approved operation', time: '2026-11-21 10:00' }
      ],
      report: {
        summary: 'Operation executed smoothly with zero untoward incidents.',
        outcomes: 'All 4 stadium gates cleared within 25 minutes post-event.',
        submittedBy: 'DSP M. Srinivas',
        submittedAt: '2026-11-26 09:40'
      }
    },
    {
      id: 'OP-305',
      name: 'Madhapur Tech Corridor Emergency Drill',
      type: 'Emergency Drill',
      description: 'Mock evacuation and ambulance route response drill.',
      objective: 'Test 6-minute emergency response SLA.',
      createdBy: 'ASI P. Kavitha',
      createdDate: '2026-12-04',
      date: '2026-12-12',
      startTime: '09:00',
      endTime: '11:30',
      duration: '2.5 Hours',
      district: 'Hyderabad',
      division: 'West Division',
      subDivision: 'Jubilee Hills SD',
      circle: 'Circle-02',
      policeStation: 'Madhapur PS',
      exactLocation: 'HITEC City Phase 1 Junction',
      mapLocation: '',
      requiredAgents: 12,
      regDeadline: '2026-12-11',
      eligibility: 'First-aid trained agents',
      agentInstructions: 'Draft instructions pending review.',
      emergencyContact: 'Madhapur PS — +91 98490 73318',
      specialNotes: '',
      status: 'Draft',
      registrationPublished: false,
      rejectionComment: '',
      agents: [],
      messages: [],
      approvalHistory: [
        { actor: 'ASI P. Kavitha', action: 'Saved as Draft', time: '2026-12-04 17:20' }
      ],
      report: null
    }
  ];

  // DOM References
  const toastEl = document.getElementById('aicopOpsToast');
  const totalBadge = document.getElementById('aicopOpsTotalBadge');
  const statusTabs = document.getElementById('aicopOpsStatusTabs');
  const searchInput = document.getElementById('aicopOpsSearchInput');
  const filterDistrict = document.getElementById('aicopOpsFilterDistrict');
  const filterStation = document.getElementById('aicopOpsFilterStation');
  const filterType = document.getElementById('aicopOpsFilterType');
  const filterYear = document.getElementById('aicopOpsFilterYear');
  const clearFiltersBtn = document.getElementById('aicopOpsClearFiltersBtn');

  const tableBody = document.getElementById('aicopOpsTableBody');
  const emptyBox = document.getElementById('aicopOpsEmptyBox');
  const pageInfoEl = document.getElementById('aicopOpsPageInfo');
  const prevBtn = document.getElementById('aicopOpsPrevBtn');
  const nextBtn = document.getElementById('aicopOpsNextBtn');

  // Create/Edit Modal
  const formModal = document.getElementById('aicopOpsFormModal');
  const formTitle = document.getElementById('aicopOpsFormTitle');
  const openCreateBtn = document.getElementById('aicopOpsOpenCreateBtn');
  const closeFormBtn = document.getElementById('aicopOpsCloseFormBtn');
  const cancelFormBtn = document.getElementById('aicopOpsCancelFormBtn');
  const saveDraftBtn = document.getElementById('aicopOpsSaveDraftBtn');
  const opsForm = document.getElementById('aicopOpsForm');
  const editIdInput = document.getElementById('opsEditId');

  const distSel = document.getElementById('opsDistrict');
  const divSel = document.getElementById('opsDivision');
  const subSel = document.getElementById('opsSubDivision');
  const cirSel = document.getElementById('opsCircle');
  const stnSel = document.getElementById('opsStation');

  // Detail & Delete Modals
  const detailModal = document.getElementById('aicopOpsDetailModal');
  const detailBody = document.getElementById('aicopOpsDetailBody');
  const closeDetailBtn = document.getElementById('aicopOpsCloseDetailBtn');
  const doneDetailBtn = document.getElementById('aicopOpsDoneDetailBtn');

  const deleteModal = document.getElementById('aicopOpsDeleteModal');
  const deleteMsg = document.getElementById('aicopOpsDeleteMsg');
  const closeDeleteBtn = document.getElementById('aicopOpsCloseDeleteBtn');
  const cancelDeleteBtn = document.getElementById('aicopOpsCancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('aicopOpsConfirmDeleteBtn');

  let activeTab = 'ALL';
  let currentPage = 1;
  const pageSize = 5;
  let deleteTargetId = null;
  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('aicop-ops-hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('aicop-ops-hidden'), 3000);
  }

  function syncGeoDropdowns(preset = null) {
    const districts = Object.keys(geoTree);
    distSel.innerHTML = districts.map((d) => `<option value="${d}">${d}</option>`).join('');
    if (preset?.district && districts.includes(preset.district)) distSel.value = preset.district;

    const divs = Object.keys(geoTree[distSel.value] || {});
    divSel.innerHTML = divs.map((dv) => `<option value="${dv}">${dv}</option>`).join('');
    if (preset?.division && divs.includes(preset.division)) divSel.value = preset.division;

    const subs = Object.keys(geoTree[distSel.value]?.[divSel.value] || {});
    subSel.innerHTML = subs.map((sb) => `<option value="${sb}">${sb}</option>`).join('');
    if (preset?.subDivision && subs.includes(preset.subDivision)) subSel.value = preset.subDivision;

    const cirs = Object.keys(geoTree[distSel.value]?.[divSel.value]?.[subSel.value] || {});
    cirSel.innerHTML = cirs.map((cr) => `<option value="${cr}">${cr}</option>`).join('');
    if (preset?.circle && cirs.includes(preset.circle)) cirSel.value = preset.circle;

    const stns = geoTree[distSel.value]?.[divSel.value]?.[subSel.value]?.[cirSel.value] || [];
    stnSel.innerHTML = stns.map((st) => `<option value="${st}">${st}</option>`).join('');
    if (preset?.policeStation && stns.includes(preset.policeStation)) stnSel.value = preset.policeStation;
  }

  distSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value }));
  divSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value }));
  subSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value, subDivision: subSel.value }));
  cirSel.addEventListener('change', () => syncGeoDropdowns({ district: distSel.value, division: divSel.value, subDivision: subSel.value, circle: cirSel.value }));

  function updateSummaryStats() {
    totalBadge.textContent = operations.length;
    document.getElementById('opsStatTotal').textContent = operations.length;
    document.getElementById('opsStatPending').textContent = operations.filter((o) => o.status === 'Pending Approval').length;
    document.getElementById('opsStatActive').textContent = operations.filter((o) => o.status === 'Approved' || o.status === 'Ongoing').length;
    document.getElementById('opsStatCompleted').textContent = operations.filter((o) => o.status === 'Completed').length;
  }

  function openCreateModal() {
    opsForm.reset();
    editIdInput.value = '';
    formTitle.textContent = 'Create Operation';
    document.getElementById('opsAutoId').value = `OP-${301 + operations.length}`;
    document.getElementById('opsDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('opsRegDeadline').value = new Date().toISOString().slice(0, 10);
    syncGeoDropdowns();
    formModal.classList.add('aicop-ops-open');
  }

  function openEditModal(opId) {
    const op = operations.find((x) => x.id === opId);
    if (!op) return;
    if (op.status === 'Completed') {
      showToast('Completed operations cannot be edited.');
      return;
    }

    editIdInput.value = op.id;
    formTitle.textContent = `Edit Operation — ${op.id}`;
    document.getElementById('opsAutoId').value = op.id;
    document.getElementById('opsName').value = op.name;
    document.getElementById('opsType').value = op.type;
    document.getElementById('opsDescription').value = op.description;
    document.getElementById('opsObjective').value = op.objective;
    document.getElementById('opsDate').value = op.date;
    document.getElementById('opsStartTime').value = op.startTime;
    document.getElementById('opsEndTime').value = op.endTime;
    document.getElementById('opsDuration').value = op.duration;
    document.getElementById('opsExactLocation').value = op.exactLocation;
    document.getElementById('opsMapLocation').value = op.mapLocation || '';
    document.getElementById('opsRequiredAgents').value = op.requiredAgents;
    document.getElementById('opsRegDeadline').value = op.regDeadline;
    document.getElementById('opsEligibility').value = op.eligibility;
    document.getElementById('opsAgentInstructions').value = op.agentInstructions;
    document.getElementById('opsEmergencyContact').value = op.emergencyContact;
    document.getElementById('opsSpecialNotes').value = op.specialNotes || '';
    syncGeoDropdowns(op);

    formModal.classList.add('aicop-ops-open');
  }

  function saveOperationFromForm(targetStatus) {
    const editingId = editIdInput.value;
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const data = {
      name: document.getElementById('opsName').value.trim(),
      type: document.getElementById('opsType').value,
      description: document.getElementById('opsDescription').value.trim(),
      objective: document.getElementById('opsObjective').value.trim(),
      date: document.getElementById('opsDate').value,
      startTime: document.getElementById('opsStartTime').value,
      endTime: document.getElementById('opsEndTime').value,
      duration: document.getElementById('opsDuration').value.trim(),
      district: distSel.value,
      division: divSel.value,
      subDivision: subSel.value,
      circle: cirSel.value,
      policeStation: stnSel.value,
      exactLocation: document.getElementById('opsExactLocation').value.trim(),
      mapLocation: document.getElementById('opsMapLocation').value.trim(),
      requiredAgents: parseInt(document.getElementById('opsRequiredAgents').value, 10) || 10,
      regDeadline: document.getElementById('opsRegDeadline').value,
      eligibility: document.getElementById('opsEligibility').value.trim(),
      agentInstructions: document.getElementById('opsAgentInstructions').value.trim(),
      emergencyContact: document.getElementById('opsEmergencyContact').value.trim(),
      specialNotes: document.getElementById('opsSpecialNotes').value.trim(),
      status: targetStatus
    };

    if (editingId) {
      operations = operations.map((op) => {
        if (op.id !== editingId) return op;
        return {
          ...op,
          ...data,
          approvalHistory: [
            ...op.approvalHistory,
            { actor: 'Inspector R. Sharma', action: `Updated operation (${targetStatus})`, time: nowStamp }
          ]
        };
      });
      showToast(`${editingId} saved as ${targetStatus}`);
    } else {
      const newId = document.getElementById('opsAutoId').value;
      operations.unshift({
        id: newId,
        createdBy: 'Inspector R. Sharma',
        createdDate: new Date().toISOString().slice(0, 10),
        registrationPublished: false,
        rejectionComment: '',
        agents: [
          { id: 'AG-201', name: 'Karthik Varma', regStatus: 'No Response', confirmed: false, attendance: 'Absent' },
          { id: 'AG-202', name: 'Ananya Rao', regStatus: 'No Response', confirmed: false, attendance: 'Absent' }
        ],
        messages: [],
        approvalHistory: [
          { actor: 'Inspector R. Sharma', action: `Created (${targetStatus})`, time: nowStamp }
        ],
        report: null,
        ...data
      });
      showToast(`${newId} created (${targetStatus})`);
    }

    formModal.classList.remove('aicop-ops-open');
    renderOperationsTable();
  }

  saveDraftBtn.addEventListener('click', () => {
    if (!document.getElementById('opsName').value.trim()) {
      showToast('Enter an Operation Name before saving draft.');
      return;
    }
    saveOperationFromForm('Draft');
  });

  opsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveOperationFromForm('Pending Approval');
  });

  // Detail Modal with Full Lifecycle Actions
  function openDetailModal(opId) {
    const op = operations.find((x) => x.id === opId);
    if (!op) return;

    const acceptedAgents = op.agents.filter((a) => a.regStatus === 'Accepted');
    const declinedAgents = op.agents.filter((a) => a.regStatus === 'Declined');
    const pendingAgents = op.agents.filter((a) => a.regStatus === 'No Response');
    const confirmedAgents = op.agents.filter((a) => a.confirmed);
    const presentCount = confirmedAgents.filter((a) => a.attendance === 'Present').length;

    let approvalControlsHtml = '';
    if (op.status === 'Pending Approval') {
      approvalControlsHtml = `
        <div class="aicop-ops-inline-bar">
          <input type="text" id="opsRejectReasonInput" class="aicop-ops-control" style="flex:1;" placeholder="Rejection reason (if rejecting)..." />
          <button type="button" class="aicop-ops-btn-sm is-green" id="opsApproveBtn">Approve Operation</button>
          <button type="button" class="aicop-ops-btn-sm is-rose" id="opsRejectBtn">Reject</button>
        </div>
      `;
    } else if (op.status === 'Draft') {
      approvalControlsHtml = `<button type="button" class="aicop-ops-btn-sm" id="opsSubmitDraftBtn">Submit Draft for Approval</button>`;
    } else if (op.status === 'Rejected' && op.rejectionComment) {
      approvalControlsHtml = `<p style="font-size:0.8rem;color:#BE123C;"><strong>Rejection Comment:</strong> ${op.rejectionComment}</p>`;
    }

    const registrationHtml =
      op.status === 'Approved' || op.status === 'Ongoing' || op.status === 'Completed'
        ? `
          <div class="aicop-ops-inline-bar">
            <span style="font-size:0.8rem;">Registration Broadcast: <strong>${op.registrationPublished ? 'Published to Agents' : 'Not Published'}</strong></span>
            ${!op.registrationPublished ? `<button type="button" class="aicop-ops-btn-sm" id="opsPublishRegBtn">Publish &amp; Notify Agents</button>` : ''}
            ${op.status === 'Approved' ? `<button type="button" class="aicop-ops-btn-sm is-green" id="opsStartOngoingBtn">Mark Ongoing</button>` : ''}
          </div>
          <div style="font-size:0.78rem;color:#475569;">
            Accepted: <strong>${acceptedAgents.length}</strong> • Declined: <strong>${declinedAgents.length}</strong> • No Response: <strong>${pendingAgents.length}</strong> • Confirmed: <strong>${confirmedAgents.length}</strong>
          </div>
          ${op.agents
            .map(
              (ag) => `
              <div class="aicop-ops-agent-row">
                <span><strong>${ag.name}</strong> (${ag.id}) — <em>${ag.regStatus}</em> ${ag.confirmed ? '• <strong>Confirmed</strong>' : ''}</span>
                <div>
                  ${ag.regStatus === 'Accepted' && !ag.confirmed ? `<button type="button" class="aicop-ops-btn-sm is-green ops-confirm-ag" data-ag="${ag.id}">Approve Participation</button>` : ''}
                </div>
              </div>
            `
            )
            .join('')}
        `
        : `<p style="font-size:0.8rem;color:#64748B;">Operation must be <strong>Approved</strong> before publishing Agent registration.</p>`;

    const attendanceHtml =
      confirmedAgents.length > 0
        ? `
          <div style="font-size:0.8rem;margin-bottom:0.35rem;">Present: <strong class="aicop-ops-mono">${presentCount} / ${confirmedAgents.length}</strong></div>
          ${confirmedAgents
            .map(
              (ag) => `
              <div class="aicop-ops-agent-row">
                <span><strong>${ag.name}</strong> (${ag.id}) — Attendance: <strong>${ag.attendance}</strong></span>
                <div class="aicop-ops-inline-bar">
                  <button type="button" class="aicop-ops-btn-sm is-green ops-att-btn" data-ag="${ag.id}" data-val="Present">Present</button>
                  <button type="button" class="aicop-ops-btn-sm is-rose ops-att-btn" data-ag="${ag.id}" data-val="Absent">Absent</button>
                </div>
              </div>
            `
            )
            .join('')}
        `
        : `<p style="font-size:0.8rem;color:#64748B;">No confirmed agents yet for attendance tracking.</p>`;

    const reportHtml = op.report
      ? `
        <div class="aicop-ops-info-tile">
          <span>Submitted Report (${op.report.submittedBy} • ${op.report.submittedAt})</span>
          <strong>${op.report.summary}</strong>
          <p style="font-size:0.79rem;color:#475569;margin-top:0.25rem;">Outcomes: ${op.report.outcomes}</p>
        </div>
      `
      : op.status === 'Ongoing' || op.status === 'Completed'
      ? `
        <div class="aicop-ops-inline-bar">
          <input type="text" id="opsReportSummaryInput" class="aicop-ops-control" style="flex:1;" placeholder="Operation summary & activities performed..." />
          <input type="text" id="opsReportOutcomeInput" class="aicop-ops-control" style="flex:1;" placeholder="Outcomes & observations..." />
          <button type="button" class="aicop-ops-btn-sm is-green" id="opsSubmitReportBtn">Complete &amp; Submit Report</button>
        </div>
      `
      : `<p style="font-size:0.8rem;color:#64748B;">Completion report becomes available once the operation is Ongoing or Completed.</p>`;

    detailBody.innerHTML = `
      <div class="aicop-ops-detail-grid">
        <div class="aicop-ops-info-tile"><span>Operation ID &amp; Status</span><strong class="aicop-ops-mono">${op.id} • ${op.status}</strong></div>
        <div class="aicop-ops-info-tile"><span>Operation Name</span><strong>${op.name}</strong></div>
        <div class="aicop-ops-info-tile"><span>Category</span><strong>${op.type}</strong></div>
        <div class="aicop-ops-info-tile"><span>Created By</span><strong>${op.createdBy} (${op.createdDate})</strong></div>
        <div class="aicop-ops-info-tile"><span>Schedule</span><strong class="aicop-ops-mono">${op.date} • ${op.startTime}–${op.endTime} (${op.duration})</strong></div>
        <div class="aicop-ops-info-tile"><span>Jurisdiction</span><strong>${op.district} → ${op.division} → ${op.policeStation}</strong></div>
        <div class="aicop-ops-info-tile aicop-ops-span-3"><span>Objective &amp; Location</span><strong>${op.objective}</strong> — ${op.exactLocation}</div>
      </div>

      <div class="aicop-ops-sec-label">Approval Workflow &amp; History</div>
      <div class="aicop-ops-workflow-box">
        ${approvalControlsHtml}
        <ul class="aicop-ops-log-list">
          ${op.approvalHistory
            .map((h) => `<li><strong>${h.actor}</strong>: ${h.action} <span class="aicop-ops-mono" style="float:right;color:#64748B;">${h.time}</span></li>`)
            .join('')}
        </ul>
      </div>

      <div class="aicop-ops-sec-label">Agent Registration &amp; Confirmation (${acceptedAgents.length}/${op.requiredAgents} Required)</div>
      <div class="aicop-ops-workflow-box">${registrationHtml}</div>

      <div class="aicop-ops-sec-label">Operation Communication</div>
      <div class="aicop-ops-workflow-box">
        <div class="aicop-ops-inline-bar">
          <input type="text" id="opsCommInput" class="aicop-ops-control" style="flex:1;" placeholder="Send instruction or schedule update to participating agents..." />
          <button type="button" class="aicop-ops-btn-sm" id="opsSendCommBtn">Send Message</button>
        </div>
        <ul class="aicop-ops-log-list">
          ${
            op.messages.length > 0
              ? op.messages.map((m) => `<li><strong>${m.sender}:</strong> ${m.text} <span class="aicop-ops-mono" style="float:right;color:#64748B;">${m.time}</span></li>`).join('')
              : '<li>No operation messages sent yet.</li>'
          }
        </ul>
      </div>

      <div class="aicop-ops-sec-label">Attendance Management</div>
      <div class="aicop-ops-workflow-box">${attendanceHtml}</div>

      <div class="aicop-ops-sec-label">Operation Completion &amp; Reports</div>
      <div class="aicop-ops-workflow-box">${reportHtml}</div>
    `;

    // Wire interactive buttons inside Detail Modal
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const approveBtn = document.getElementById('opsApproveBtn');
    if (approveBtn) {
      approveBtn.onclick = () => {
        op.status = 'Approved';
        op.approvalHistory.push({ actor: 'Admin Command', action: 'Approved operation', time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`${op.id} Approved`);
      };
    }

    const rejectBtn = document.getElementById('opsRejectBtn');
    if (rejectBtn) {
      rejectBtn.onclick = () => {
        const reason = document.getElementById('opsRejectReasonInput').value.trim() || 'Incomplete deployment details';
        op.status = 'Rejected';
        op.rejectionComment = reason;
        op.approvalHistory.push({ actor: 'Admin Command', action: `Rejected (${reason})`, time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`${op.id} Rejected`);
      };
    }

    const submitDraftBtn = document.getElementById('opsSubmitDraftBtn');
    if (submitDraftBtn) {
      submitDraftBtn.onclick = () => {
        op.status = 'Pending Approval';
        op.approvalHistory.push({ actor: 'Inspector R. Sharma', action: 'Submitted draft for approval', time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`${op.id} submitted for approval`);
      };
    }

    const pubRegBtn = document.getElementById('opsPublishRegBtn');
    if (pubRegBtn) {
      pubRegBtn.onclick = () => {
        op.registrationPublished = true;
        op.approvalHistory.push({ actor: 'Admin Command', action: 'Published registration & notified eligible agents', time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`Registration notifications sent for ${op.id}`);
      };
    }

    const startOngoingBtn = document.getElementById('opsStartOngoingBtn');
    if (startOngoingBtn) {
      startOngoingBtn.onclick = () => {
        op.status = 'Ongoing';
        op.approvalHistory.push({ actor: 'Inspector R. Sharma', action: 'Marked operation Ongoing', time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`${op.id} is now Ongoing`);
      };
    }

    detailBody.querySelectorAll('.ops-confirm-ag').forEach((btn) => {
      btn.onclick = () => {
        const ag = op.agents.find((a) => a.id === btn.dataset.ag);
        if (ag) ag.confirmed = true;
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`Confirmed ${ag.name} for ${op.id}`);
      };
    });

    detailBody.querySelectorAll('.ops-att-btn').forEach((btn) => {
      btn.onclick = () => {
        const ag = op.agents.find((a) => a.id === btn.dataset.ag);
        if (ag) ag.attendance = btn.dataset.val;
        renderOperationsTable();
        openDetailModal(op.id);
      };
    });

    const sendCommBtn = document.getElementById('opsSendCommBtn');
    if (sendCommBtn) {
      sendCommBtn.onclick = () => {
        const msg = document.getElementById('opsCommInput').value.trim();
        if (!msg) return;
        op.messages.unshift({ sender: 'Inspector R. Sharma', text: msg, time: nowStamp.slice(11) });
        openDetailModal(op.id);
        showToast('Message sent to operation participants');
      };
    }

    const submitRepBtn = document.getElementById('opsSubmitReportBtn');
    if (submitRepBtn) {
      submitRepBtn.onclick = () => {
        const summary = document.getElementById('opsReportSummaryInput').value.trim() || 'Operation completed as scheduled.';
        const outcomes = document.getElementById('opsReportOutcomeInput').value.trim() || 'All objectives met.';
        op.status = 'Completed';
        op.report = {
          summary,
          outcomes,
          submittedBy: 'Inspector R. Sharma',
          submittedAt: nowStamp
        };
        op.approvalHistory.push({ actor: 'Inspector R. Sharma', action: 'Completed operation & submitted report', time: nowStamp });
        renderOperationsTable();
        openDetailModal(op.id);
        showToast(`Completion report submitted for ${op.id}`);
      };
    }

    detailModal.classList.add('aicop-ops-open');
  }

  function openDeleteModal(opId) {
    const op = operations.find((x) => x.id === opId);
    if (!op) return;
    if (op.status === 'Ongoing' || op.status === 'Completed') {
      showToast(`Cannot delete ${op.status} operation (${op.id}).`);
      return;
    }
    deleteTargetId = opId;
    deleteMsg.textContent = `Delete operation "${op.name}" (${op.id})?`;
    deleteModal.classList.add('aicop-ops-open');
  }

  confirmDeleteBtn.addEventListener('click', () => {
    if (deleteTargetId) {
      operations = operations.filter((x) => x.id !== deleteTargetId);
      showToast(`Deleted operation ${deleteTargetId}`);
      deleteTargetId = null;
    }
    deleteModal.classList.remove('aicop-ops-open');
    renderOperationsTable();
  });

  function renderOperationsTable() {
    updateSummaryStats();
    const q = searchInput.value.trim().toLowerCase();
    const distF = filterDistrict.value;
    const stnF = filterStation.value;
    const typeF = filterType.value;
    const yearF = filterYear.value;

    const filtered = operations.filter((op) => {
      if (activeTab !== 'ALL' && op.status !== activeTab) return false;
      if (distF !== 'ALL' && op.district !== distF) return false;
      if (stnF !== 'ALL' && op.policeStation !== stnF) return false;
      if (typeF !== 'ALL' && op.type !== typeF) return false;
      if (yearF !== 'ALL' && !op.date.startsWith(yearF)) return false;
      if (q && !op.id.toLowerCase().includes(q) && !op.name.toLowerCase().includes(q)) return false;
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;

    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      emptyBox.classList.remove('aicop-ops-hidden');
      return;
    }

    emptyBox.classList.add('aicop-ops-hidden');
    tableBody.innerHTML = pageItems
      .map((op) => {
        const badgeCls =
          op.status === 'Completed'
            ? 'ops-completed'
            : op.status === 'Ongoing'
            ? 'ops-ongoing'
            : op.status === 'Approved'
            ? 'ops-approved'
            : op.status === 'Pending Approval'
            ? 'ops-pending'
            : op.status === 'Rejected'
            ? 'ops-rejected'
            : 'ops-draft';

        const acceptedCount = op.agents.filter((a) => a.regStatus === 'Accepted').length;
        const presentCount = op.agents.filter((a) => a.attendance === 'Present').length;
        const isLocked = op.status === 'Completed';

        return `
          <tr data-op-id="${op.id}">
            <td><span class="aicop-ops-id-pill aicop-ops-mono">${op.id}</span></td>
            <td><strong>${op.name}</strong></td>
            <td>${op.type}</td>
            <td class="aicop-ops-mono">${op.date}</td>
            <td>${op.policeStation}</td>
            <td class="aicop-ops-mono">${acceptedCount}/${op.requiredAgents} (${presentCount} Attd)</td>
            <td><span class="aicop-ops-badge ${badgeCls}">${op.status}</span></td>
            <td>
              <div class="aicop-ops-row-btns">
                <button type="button" class="aicop-ops-act view" data-op-id="${op.id}">Details</button>
                <button type="button" class="aicop-ops-act edit" data-op-id="${op.id}" ${isLocked ? 'disabled' : ''}>Edit</button>
                <button type="button" class="aicop-ops-act del" data-op-id="${op.id}" ${isLocked ? 'disabled' : ''}>Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  tableBody.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('.aicop-ops-act.view');
    if (viewBtn) {
      e.stopPropagation();
      openDetailModal(viewBtn.dataset.opId);
      return;
    }
    const editBtn = e.target.closest('.aicop-ops-act.edit');
    if (editBtn) {
      e.stopPropagation();
      openEditModal(editBtn.dataset.opId);
      return;
    }
    const delBtn = e.target.closest('.aicop-ops-act.del');
    if (delBtn) {
      e.stopPropagation();
      openDeleteModal(delBtn.dataset.opId);
      return;
    }
    const row = e.target.closest('tr[data-op-id]');
    if (row) openDetailModal(row.dataset.opId);
  });

  statusTabs.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.aicop-ops-tab');
    if (!tabBtn) return;
    statusTabs.querySelectorAll('.aicop-ops-tab').forEach((t) => t.classList.remove('aicop-ops-tab-active'));
    tabBtn.classList.add('aicop-ops-tab-active');
    activeTab = tabBtn.dataset.tab;
    currentPage = 1;
    renderOperationsTable();
  });

  [searchInput, filterDistrict, filterStation, filterType, filterYear].forEach((el) => {
    el.addEventListener('input', () => {
      currentPage = 1;
      renderOperationsTable();
    });
    el.addEventListener('change', () => {
      currentPage = 1;
      renderOperationsTable();
    });
  });

  clearFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    filterDistrict.value = 'ALL';
    filterStation.value = 'ALL';
    filterType.value = 'ALL';
    filterYear.value = 'ALL';
    currentPage = 1;
    renderOperationsTable();
  });

  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderOperationsTable();
    }
  });
  nextBtn.addEventListener('click', () => {
    currentPage += 1;
    renderOperationsTable();
  });

  openCreateBtn.addEventListener('click', openCreateModal);
  closeFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-ops-open'));
  cancelFormBtn.addEventListener('click', () => formModal.classList.remove('aicop-ops-open'));
  closeDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-ops-open'));
  doneDetailBtn.addEventListener('click', () => detailModal.classList.remove('aicop-ops-open'));
  closeDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-ops-open'));
  cancelDeleteBtn.addEventListener('click', () => deleteModal.classList.remove('aicop-ops-open'));

  [formModal, detailModal, deleteModal].forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m) m.classList.remove('aicop-ops-open');
    });
  });

  renderOperationsTable();
})();