<template>
  <AppTabsLayout>
    <div class="cf">
      <!-- ===================== Header ===================== -->
      <header class="cf-head">
        <div class="cf-head-main">
          <h1>การเงิน</h1>
          <div class="cf-month" role="group" aria-label="เลือกเดือน">
            <button type="button" class="cf-icon-btn" aria-label="เดือนก่อน" @click="shiftMonth(-1)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <span class="cf-month-label" aria-live="polite">{{ monthLabel }}</span>
            <button type="button" class="cf-icon-btn" aria-label="เดือนถัดไป" @click="shiftMonth(1)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
            <button v-if="!isCurrentMonth" type="button" class="cf-link-btn" @click="viewMonth = getThisMonthTH()">เดือนนี้</button>
          </div>
        </div>

        <div class="cf-head-actions">
          <label class="cf-book">
            <span class="cf-dot" :style="{ background: selectedBook?.color || 'var(--brand)' }" aria-hidden="true" />
            <select :value="selectedBookId" aria-label="สมุดบัญชี" @change="selectBook(($event.target as HTMLSelectElement).value)">
              <option value="all">ทุกสมุด</option>
              <option v-for="b in books" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
            <svg class="cf-book-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </label>

          <div ref="moreMenuRef" class="cf-more">
            <button
              type="button"
              class="cf-icon-btn"
              aria-label="ตัวเลือกเพิ่มเติม"
              aria-haspopup="menu"
              :aria-expanded="isMoreMenuOpen"
              @click="isMoreMenuOpen = !isMoreMenuOpen"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></svg>
            </button>
            <div v-if="isMoreMenuOpen" class="cf-menu" role="menu">
              <button type="button" role="menuitem" @click="runMenuAction(openManageBooksModal)">จัดการสมุดบัญชี</button>
              <button type="button" role="menuitem" @click="runMenuAction(openCreateBookModal)">สร้างสมุดใหม่</button>
              <button type="button" role="menuitem" :disabled="transactions.length === 0" @click="runMenuAction(openExportModal)">ส่งออกข้อมูล (PDF / Excel / CSV)</button>
              <button type="button" role="menuitem" :disabled="isLoading || isLoadingBooks" @click="runMenuAction(refreshData)">รีเฟรชข้อมูล</button>
            </div>
          </div>

          <button type="button" class="cf-primary" @click="openAddTransactionModal()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            <span>เพิ่มรายการ</span>
          </button>
        </div>
      </header>

      <p v-if="errorMessage" class="cf-alert" role="alert">{{ errorMessage }}</p>

      <!-- ===================== Month summary ===================== -->
      <section class="cf-summary" :aria-label="summaryScope === 'month' ? 'สรุปเดือนที่เลือก' : 'สรุปทั้งหมด'">
        <header class="cf-summary-head">
          <h2>{{ summaryScope === 'month' ? `สรุป${monthLabel}` : 'สรุปทั้งหมด' }}</h2>
          <div class="cf-seg cf-seg--sm" role="tablist" aria-label="ช่วงของยอดสรุป">
            <button type="button" role="tab" :aria-selected="summaryScope === 'month'" :class="{ on: summaryScope === 'month' }" @click="summaryScope = 'month'">เดือนนี้</button>
            <button type="button" role="tab" :aria-selected="summaryScope === 'all'" :class="{ on: summaryScope === 'all' }" @click="summaryScope = 'all'">ทั้งหมด</button>
          </div>
        </header>
        <div class="cf-summary-figs">
          <div>
            <span>รับ</span>
            <b class="num tone-in">+{{ formatMoney(totalIncome) }}</b>
          </div>
          <div>
            <span>จ่าย</span>
            <b class="num tone-out">−{{ formatMoney(totalExpense) }}</b>
          </div>
          <div>
            <span>{{ summaryScope === 'month' ? 'คงเหลือเดือนนี้' : 'คงเหลือทั้งหมด' }}</span>
            <b class="num" :class="{ 'tone-out': remainingBalance < 0 }">{{ formatSigned(remainingBalance) }}</b>
          </div>
        </div>
        <div class="cf-meter" aria-hidden="true">
          <i :class="{ over: overspentAmount > 0 }" :style="{ width: `${expenseProgressPercent}%` }" />
        </div>
        <p class="cf-summary-note">
          <span>{{ summaryCaption }}</span>
          <span v-if="summaryScope === 'month'">ยอดสะสมทั้งสมุด <b class="num" :class="{ 'tone-out': bookBalance < 0 }">{{ bookBalance < 0 ? '−' : '' }}{{ formatMoney(bookBalance) }}</b></span>
        </p>
      </section>

      <!-- ===================== Sub tabs ===================== -->
      <nav class="cf-tabs" role="tablist" aria-label="มุมมองการเงิน">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :class="{ on: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
          <em v-if="tab.id === 'ledger' && monthTransactions.length" class="num">{{ monthTransactions.length }}</em>
          <em v-if="tab.id === 'recurring' && recurringDueSoonCount" class="num is-alert">{{ recurringDueSoonCount }}</em>
        </button>
      </nav>

      <!-- ===================== Overview ===================== -->
      <div v-show="activeTab === 'overview'" class="cf-overview">
        <div class="cf-col">
          <section class="cf-card cf-cal" aria-label="ปฏิทินรายจ่าย">
            <div class="cf-cal-week" aria-hidden="true">
              <span v-for="w in TH_WEEKDAYS" :key="w">{{ w }}</span>
            </div>
            <div class="cf-cal-grid">
              <template v-for="(cell, idx) in calendarCells" :key="cell ? cell.date : `blank-${idx}`">
                <span v-if="!cell" class="cf-cal-blank" aria-hidden="true" />
                <button
                  v-else
                  type="button"
                  class="cf-cal-cell"
                  :class="[`lv-${cell.level}`, { today: cell.isToday, selected: cell.date === selectedDate, future: cell.isFuture }]"
                  :aria-label="cell.ariaLabel"
                  :aria-pressed="cell.date === selectedDate"
                  @click="selectedDate = cell.date"
                >
                  <span class="cf-cal-top">
                    <span class="cf-cal-day">{{ cell.day }}</span>
                    <i v-if="cell.dueCount" class="cf-due-dot" aria-hidden="true" />
                  </span>
                  <span class="cf-cal-figs">
                    <span v-if="cell.income" class="num tone-in">+{{ formatCompact(cell.income) }}</span>
                    <span v-if="cell.expense" class="num">{{ formatCompact(cell.expense) }}</span>
                  </span>
                </button>
              </template>
            </div>
            <div class="cf-cal-legend">
              <span class="cf-legend-scale">จ่ายน้อย <i class="lv-1" /><i class="lv-2" /><i class="lv-3" /><i class="lv-4" /> จ่ายมาก</span>
              <span class="cf-legend-due"><i class="cf-due-dot" aria-hidden="true" /> ครบกำหนดรายจ่ายประจำ</span>
            </div>
          </section>

          <section class="cf-card cf-card--flush" aria-live="polite">
            <header class="cf-day-head">
              <div class="cf-day-title">
                <h2>{{ selectedDateLabel }}</h2>
                <p v-if="selectedDay" class="num">
                  สุทธิ <b :class="selectedDay.balance < 0 ? 'tone-out' : 'tone-in'">{{ formatSigned(selectedDay.balance) }}</b>
                  · ยกไป <b>{{ selectedDay.closingBalance < 0 ? '−' : '' }}{{ formatMoney(selectedDay.closingBalance) }}</b>
                </p>
                <p v-else>ไม่มีรายการในวันนี้</p>
              </div>
              <button type="button" class="cf-ghost" @click="openAddTransactionModal(selectedDate)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                <span>เพิ่มในวันนี้</span>
              </button>
            </header>

            <ul v-if="selectedDues.length" class="cf-rows">
              <li v-for="r in selectedDues" :key="`due-${r.id}`">
                <button type="button" class="cf-row" @click="openEditRecurringModal(r)">
                  <span class="cf-row-text">
                    <strong>{{ r.title }}</strong>
                    <small class="tone-soon">ครบกำหนดรายจ่ายประจำ</small>
                  </span>
                  <span class="cf-row-amt num">{{ formatMoney(r.amount) }}</span>
                </button>
              </li>
            </ul>

            <ul v-if="selectedDay" class="cf-rows">
              <li v-for="item in selectedDay.items" :key="item.id">
                <button type="button" class="cf-row" @click="openEditTransactionModal(item)">
                  <span class="cf-row-text">
                    <strong>{{ item.category || 'ไม่ระบุหมวดหมู่' }}</strong>
                    <small>
                      <span v-if="selectedBookId === 'all' && getBookById(item.book_id)" class="cf-book-tag">
                        <i :style="{ background: getBookById(item.book_id)?.color || 'var(--brand)' }" />{{ getBookById(item.book_id)?.name }}
                      </span>
                      {{ item.description || '' }}
                    </small>
                  </span>
                  <span class="cf-row-amt num" :class="item.type === 'income' ? 'tone-in' : 'tone-out'">{{ item.type === 'income' ? '+' : '−' }}{{ formatMoney(item.amount) }}</span>
                </button>
              </li>
            </ul>
          </section>
        </div>

        <div class="cf-col cf-col--side">
          <section class="cf-card cf-card--flush">
            <header class="cf-card-head">
              <h2>ใกล้ครบกำหนด</h2>
              <button type="button" class="cf-link-btn" @click="activeTab = 'recurring'">รายจ่ายประจำทั้งหมด {{ recurringExpenses.length }}</button>
            </header>
            <p v-if="!dueSoon.length" class="cf-muted cf-pad">ไม่มีรายจ่ายประจำที่ครบกำหนดใน 7 วันนี้</p>
            <ul v-else class="cf-rows">
              <li v-for="{ r, info } in dueSoon" :key="r.id" class="cf-bill">
                <button type="button" class="cf-bill-main" @click="openEditRecurringModal(r)">
                  <span class="cf-bill-date num" :class="`tone-${info.tone}`">{{ formatDueDate(info.nextDue) }}</span>
                  <span class="cf-row-text">
                    <strong>{{ r.title }}</strong>
                    <small :class="`tone-${info.tone}`">{{ info.label }}</small>
                  </span>
                  <span class="cf-row-amt num">{{ formatMoney(r.amount) }}</span>
                </button>
                <button type="button" class="cf-pay" :disabled="isPayingRecurringId === r.id" @click="payRecurring(r)">
                  {{ isPayingRecurringId === r.id ? 'กำลังบันทึก…' : 'จ่ายแล้ว' }}
                </button>
              </li>
            </ul>
          </section>

          <section class="cf-card">
            <header class="cf-card-head cf-card-head--inset">
              <h2>แยกตามหมวด</h2>
              <div class="cf-seg" role="tablist" aria-label="ประเภท">
                <button type="button" role="tab" :aria-selected="categoryView === 'expense'" :class="{ on: categoryView === 'expense' }" @click="categoryView = 'expense'">รายจ่าย</button>
                <button type="button" role="tab" :aria-selected="categoryView === 'income'" :class="{ on: categoryView === 'income' }" @click="categoryView = 'income'">รายรับ</button>
              </div>
            </header>
            <p v-if="!categoryRows.length" class="cf-muted">ยังไม่มี{{ categoryView === 'expense' ? 'รายจ่าย' : 'รายรับ' }}ในเดือนนี้</p>
            <ul v-else class="cf-cats" :class="categoryView === 'income' ? 'is-in' : 'is-out'">
              <li v-for="c in categoryRows" :key="c.name">
                <span class="cf-cat-name">{{ c.name }}</span>
                <span class="cf-cat-bar" aria-hidden="true"><i :style="{ width: `${c.width}%` }" /></span>
                <b class="num">{{ formatMoney(c.amount) }}</b>
                <em class="num">{{ c.pct }}%</em>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <!-- ===================== Ledger ===================== -->
      <div v-show="activeTab === 'ledger'" class="cf-stack">
        <div class="cf-ledger-tools">
          <div class="cf-seg" role="tablist" aria-label="กรองประเภทรายการ">
            <button type="button" role="tab" :aria-selected="ledgerTypeFilter === 'all'" :class="{ on: ledgerTypeFilter === 'all' }" @click="ledgerTypeFilter = 'all'">ทั้งหมด</button>
            <button type="button" role="tab" :aria-selected="ledgerTypeFilter === 'income'" :class="{ on: ledgerTypeFilter === 'income' }" @click="ledgerTypeFilter = 'income'">รายรับ</button>
            <button type="button" role="tab" :aria-selected="ledgerTypeFilter === 'expense'" :class="{ on: ledgerTypeFilter === 'expense' }" @click="ledgerTypeFilter = 'expense'">รายจ่าย</button>
          </div>
          <span class="cf-muted">
            {{ monthTransactions.length }} รายการ · ยกมา
            <b class="num">{{ monthOpeningBalance < 0 ? '−' : '' }}{{ formatMoney(monthOpeningBalance) }}</b>
          </span>
        </div>

        <div v-if="isLoading" class="cf-skel" aria-label="กำลังโหลด"><i v-for="i in 3" :key="i" /></div>

        <div v-else-if="!visibleLedger.length" class="cf-empty">
          <strong>ยังไม่มีรายการใน{{ monthLabel }}</strong>
          <p>บันทึกรายรับหรือรายจ่ายแรกของเดือนนี้ได้เลย</p>
          <button type="button" class="cf-primary" @click="openAddTransactionModal()">เพิ่มรายการ</button>
        </div>

        <template v-else>
        <section v-for="group in visibleLedger" :key="group.date" class="cf-card cf-card--flush">
          <header class="cf-lg-head">
            <h3>{{ formatDayLabel(group.date) }}</h3>
            <span class="num">
              สุทธิ <b :class="group.balance < 0 ? 'tone-out' : 'tone-in'">{{ formatSigned(group.balance) }}</b>
              · ยกไป <b>{{ group.closingBalance < 0 ? '−' : '' }}{{ formatMoney(group.closingBalance) }}</b>
            </span>
          </header>
          <ul class="cf-rows">
            <li v-for="item in group.items" :key="item.id" class="cf-tx">
              <button type="button" class="cf-row" :disabled="isDeletingId === item.id" @click="openEditTransactionModal(item)">
                <span class="cf-row-text">
                  <strong>{{ item.category || 'ไม่ระบุหมวดหมู่' }}</strong>
                  <small>
                    <span v-if="selectedBookId === 'all' && getBookById(item.book_id)" class="cf-book-tag">
                      <i :style="{ background: getBookById(item.book_id)?.color || 'var(--brand)' }" />{{ getBookById(item.book_id)?.name }}
                    </span>
                    {{ item.description || '' }}
                  </small>
                </span>
                <span class="cf-row-amt num" :class="item.type === 'income' ? 'tone-in' : 'tone-out'">{{ item.type === 'income' ? '+' : '−' }}{{ formatMoney(item.amount) }}</span>
              </button>
              <button
                type="button"
                class="cf-icon-btn cf-del"
                aria-label="ลบรายการ"
                title="ลบรายการ"
                :disabled="isDeletingId === item.id"
                @click="deleteTransaction(item.id)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" /></svg>
              </button>
            </li>
          </ul>
        </section>
        </template>
      </div>

      <!-- ===================== Recurring ===================== -->
      <div v-show="activeTab === 'recurring'" class="cf-stack">
        <section class="cf-card cf-rec-head">
          <div>
            <span>รวมต่อเดือน</span>
            <b class="num">{{ formatMoney(recurringTotalMonthly) }}</b>
          </div>
          <div>
            <span>ครบกำหนดใน 3 วัน</span>
            <b class="num" :class="{ 'tone-soon': recurringDueSoonCount > 0 }">{{ recurringDueSoonCount }}</b>
          </div>
          <button type="button" class="cf-primary" @click="openAddRecurringModal">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            <span>เพิ่มรายจ่ายประจำ</span>
          </button>
        </section>

        <div v-if="isLoadingRecurring" class="cf-skel" aria-label="กำลังโหลด"><i v-for="i in 2" :key="i" /></div>

        <div v-else-if="!recurringExpenses.length" class="cf-empty">
          <strong>ยังไม่มีรายจ่ายประจำ</strong>
          <p>บันทึกค่าเช่า ค่างวด ค่าเน็ต หรือบริการรายเดือน แล้วระบบจะเตือนเมื่อใกล้ครบกำหนด</p>
        </div>

        <section v-else class="cf-card cf-card--flush">
          <ul class="cf-rows">
            <li v-for="{ r, info } in recurringSorted" :key="r.id" class="cf-bill">
              <button type="button" class="cf-bill-main" @click="openEditRecurringModal(r)">
                <span class="cf-bill-date num" :class="`tone-${info.tone}`">{{ formatDueDate(info.nextDue) }}</span>
                <span class="cf-row-text">
                  <strong>{{ r.title }}</strong>
                  <small>
                    <span :class="`tone-${info.tone}`">{{ info.label }}</span>
                    · ทุกวันที่ {{ r.dayOfMonthDue }}
                    · {{ r.isIndefinite || !r.endDate ? 'ไม่มีกำหนดสิ้นสุด' : `ถึง ${formatShortDate(r.endDate)}` }}
                    <span v-if="selectedBookId === 'all' && getBookById(r.bookId)" class="cf-book-tag">
                      <i :style="{ background: getBookById(r.bookId)?.color || 'var(--brand)' }" />{{ getBookById(r.bookId)?.name }}
                    </span>
                  </small>
                </span>
                <span class="cf-row-amt num">{{ formatMoney(r.amount) }}</span>
              </button>
              <button type="button" class="cf-pay" :disabled="isPayingRecurringId === r.id" @click="payRecurring(r)">
                {{ isPayingRecurringId === r.id ? 'กำลังบันทึก…' : 'จ่ายแล้ว' }}
              </button>
            </li>
          </ul>
        </section>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div v-if="isEntryModalOpen" class="cxm-overlay" @click.self="isEntryModalOpen = false">
          <Transition name="modal">
            <div v-if="isEntryModalOpen" class="cxm" :class="form.type === 'income' ? 'cxm--in' : 'cxm--out'" role="dialog" aria-modal="true">
              <header class="cxm-head">
                <span class="cxm-badge">{{ form.type === 'income' ? '📈' : '📉' }}</span>
                <div class="cxm-head-txt">
                  <h3>{{ modalTitle }}</h3>
                  <p>{{ modalSubtitle }}</p>
                </div>
                <button type="button" class="cxm-x" aria-label="ปิด" @click="() => { isEntryModalOpen = false; resetForm() }">✕</button>
              </header>

              <form class="cxm-form" @submit.prevent="submitTransaction">
                <div class="cxm-body">
                  <div class="cxm-seg" role="radiogroup" aria-label="ประเภท">
                    <button type="button" class="seg-in" :class="{ on: form.type === 'income' }" @click="form.type = 'income'">📈 รายรับ</button>
                    <button type="button" class="seg-out" :class="{ on: form.type === 'expense' }" @click="form.type = 'expense'">📉 รายจ่าย</button>
                  </div>

                  <div class="cxm-money">
                    <label for="cx-amount">จำนวนเงิน (บาท) <i>*</i> <small>รองรับ +, -, *, /</small></label>
                    <div class="cxm-money-box">
                      <span>฿</span>
                      <input
                        id="cx-amount"
                        v-model="form.amount"
                        type="text"
                        inputmode="decimal"
                        placeholder="0.00 หรือ 100+50*2"
                        @blur="evaluateAmountExpression"
                        @keydown.enter.prevent="evaluateAmountExpression"
                      >
                    </div>
                    <div v-if="calculatedAmount !== null && form.amount && !isNaN(Number(form.amount)) === false" class="cxm-calc">
                      <span>คำนวณได้</span>
                      <b>฿{{ formatCurrency(calculatedAmount).replace('฿', '') }}</b>
                      <button type="button" @click="applyCalculatedAmount">ใช้ค่านี้</button>
                    </div>
                  </div>

                  <div class="cxm-row">
                    <div class="cxm-f">
                      <label>วันที่</label>
                      <input v-model="form.entryDate" type="date" class="cxm-in">
                    </div>
                    <div v-if="books.length > 0" class="cxm-f">
                      <label>สมุดบัญชี</label>
                      <select v-model="form.bookId" class="cxm-in">
                        <option v-for="b in books" :key="b.id" :value="b.id">{{ b.icon }} {{ b.name }} {{ b.isDefault ? '(สมุดหลัก)' : '' }}</option>
                      </select>
                    </div>
                  </div>

                  <div ref="categoryComboboxRef" class="cxm-f cxm-combo">
                    <label>หมวดหมู่</label>
                    <input
                      v-model="categorySearch"
                      type="text"
                      maxlength="80"
                      placeholder="พิมพ์ค้นหาหรือสร้างหมวดหมู่ใหม่..."
                      autocomplete="off"
                      class="cxm-in"
                      @focus="isCategoryDropdownOpen = true"
                      @keydown.down.prevent="navigateCategoryOption(1)"
                      @keydown.up.prevent="navigateCategoryOption(-1)"
                      @keydown.enter.prevent="selectHighlightedCategory"
                      @keydown.escape="isCategoryDropdownOpen = false"
                    >
                    <div v-if="isCategoryDropdownOpen && (filteredCategories.length > 0 || categorySearch.trim())" class="cxm-menu">
                      <button
                        v-for="(cat, idx) in filteredCategories"
                        :key="cat"
                        type="button"
                        :class="{ hi: idx === highlightedCategoryIndex }"
                        @mousedown.prevent="selectCategory(cat)"
                      >{{ cat }}</button>
                      <button
                        v-if="categorySearch.trim() && !categoryExactMatch"
                        type="button"
                        class="new"
                        :class="{ hi: highlightedCategoryIndex === filteredCategories.length }"
                        @mousedown.prevent="selectCategory(categorySearch.trim())"
                      >➕ สร้าง "{{ categorySearch.trim() }}"</button>
                      <p v-if="filteredCategories.length === 0 && !categorySearch.trim()">พิมพ์เพื่อค้นหาหรือสร้างหมวดหมู่ใหม่</p>
                    </div>
                  </div>

                  <div class="cxm-f">
                    <label>รายละเอียด <small>(ไม่บังคับ)</small></label>
                    <textarea v-model="form.description" rows="2" maxlength="300" placeholder="บันทึกเพิ่มเติม..." class="cxm-in"></textarea>
                  </div>
                </div>

                <footer class="cxm-foot">
                  <button type="button" class="cxm-btn" @click="() => { isEntryModalOpen = false; resetForm() }">ยกเลิก</button>
                  <button type="submit" class="cxm-btn cxm-btn--main" :disabled="isSubmitting">
                    <span v-if="isSubmitting" class="cxm-spin"></span>
                    {{ submitButtonText }}
                  </button>
                </footer>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Add/Edit Recurring Expense Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div v-if="isRecurringModalOpen" class="cxm-overlay" @click.self="isRecurringModalOpen = false">
          <Transition name="modal">
            <div v-if="isRecurringModalOpen" class="cxm cxm--amber" role="dialog" aria-modal="true">
              <header class="cxm-head">
                <span class="cxm-badge">🔄</span>
                <div class="cxm-head-txt">
                  <h3>{{ editingRecurringId ? 'แก้ไขรายจ่ายประจำ' : 'เพิ่มรายจ่ายประจำ' }}</h3>
                  <p>กำหนดการจ่ายเงินที่ต้องทำซ้ำทุกเดือน</p>
                </div>
                <button type="button" class="cxm-x" aria-label="ปิด" @click="isRecurringModalOpen = false">✕</button>
              </header>

              <form class="cxm-form" @submit.prevent="submitRecurring">
                <div class="cxm-body">
                  <div class="cxm-f">
                    <label>ชื่อรายการ <i>*</i></label>
                    <input v-model="recurringForm.title" type="text" placeholder="เช่น ค่าเช่าห้อง, ค่าเน็ต, ค่าน้ำค่าไฟ" required class="cxm-in" />
                  </div>

                  <div class="cxm-row">
                    <div class="cxm-f">
                      <label>จำนวนเงิน (฿) <i>*</i> <small>รองรับ +, -, *, /</small></label>
                      <input
                        v-model="recurringForm.amount"
                        type="text"
                        inputmode="decimal"
                        placeholder="0.00 หรือ 100+50"
                        required
                        class="cxm-in"
                        @blur="evaluateRecurringAmountExpression"
                        @keydown.enter.prevent="evaluateRecurringAmountExpression"
                      />
                      <div v-if="calculatedRecurringAmount !== null && recurringForm.amount && !isNaN(Number(recurringForm.amount)) === false" class="cxm-calc">
                        <span>คำนวณได้</span>
                        <b>฿{{ formatCurrency(calculatedRecurringAmount).replace('฿', '') }}</b>
                        <button type="button" @click="applyCalculatedRecurringAmount">ใช้</button>
                      </div>
                    </div>
                    <div class="cxm-f">
                      <label>กำหนดจ่ายทุกวันที่ <i>*</i></label>
                      <input v-model.number="recurringForm.dayOfMonthDue" type="number" min="1" max="31" required class="cxm-in" />
                    </div>
                  </div>

                  <div class="cxm-row">
                    <div class="cxm-f">
                      <label>หมวดหมู่</label>
                      <input v-model="recurringForm.category" type="text" placeholder="ค่าใช้จ่ายประจำ" class="cxm-in" />
                    </div>
                    <div v-if="books.length > 0" class="cxm-f">
                      <label>สมุดบัญชี</label>
                      <select v-model="recurringForm.bookId" class="cxm-in">
                        <option v-for="b in books" :key="b.id" :value="b.id">{{ b.icon }} {{ b.name }} {{ b.isDefault ? '(สมุดหลัก)' : '' }}</option>
                      </select>
                    </div>
                  </div>

                  <label class="cxm-switch">
                    <span>
                      <strong>ไม่มีกำหนดสิ้นสุด</strong>
                      <small>จ่ายต่อเนื่องไปเรื่อยๆ จนกว่าจะยกเลิก</small>
                    </span>
                    <input v-model="recurringForm.isIndefinite" type="checkbox" />
                    <i></i>
                  </label>

                  <div class="cxm-row">
                    <div class="cxm-f">
                      <label>วันที่เริ่ม</label>
                      <input v-model="recurringForm.startDate" type="date" required class="cxm-in" />
                    </div>
                    <div v-if="!recurringForm.isIndefinite" class="cxm-f">
                      <label>วันที่สิ้นสุด</label>
                      <input v-model="recurringForm.endDate" type="date" required class="cxm-in" />
                    </div>
                  </div>
                </div>

                <footer class="cxm-foot">
                  <button v-if="editingRecurringId" type="button" class="cxm-btn cxm-btn--danger" :disabled="isDeletingRecurring" @click="deleteRecurring">
                    {{ isDeletingRecurring ? 'กำลังลบ...' : 'ลบรายการ' }}
                  </button>
                  <span class="cxm-grow"></span>
                  <button type="button" class="cxm-btn" @click="isRecurringModalOpen = false">ยกเลิก</button>
                  <button type="submit" class="cxm-btn cxm-btn--main" :disabled="isSubmittingRecurring">
                    <span v-if="isSubmittingRecurring" class="cxm-spin"></span>
                    {{ editingRecurringId ? 'บันทึกการแก้ไข' : 'เพิ่มรายการ' }}
                  </button>
                </footer>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Export Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div v-if="isExportModalOpen" class="cxm-overlay" @click.self="isExportModalOpen = false">
          <Transition name="modal">
            <div v-if="isExportModalOpen" class="cxm" role="dialog" aria-modal="true">
              <header class="cxm-head">
                <span class="cxm-badge">📥</span>
                <div class="cxm-head-txt">
                  <h3>Export ไฟล์รายการ</h3>
                  <p>เลือกช่วงเวลาและรูปแบบไฟล์ที่ต้องการ</p>
                </div>
                <button type="button" class="cxm-x" aria-label="ปิด" @click="isExportModalOpen = false">✕</button>
              </header>

              <div class="cxm-body">
                <div class="cxm-f">
                  <label>1. เลือกช่วงเวลาข้อมูล</label>
                  <div class="cxm-seg cxm-seg--3">
                    <button type="button" :class="{ on: exportScope === 'month' }" @click="exportScope = 'month'">📅 รายเดือน</button>
                    <button type="button" :class="{ on: exportScope === 'year' }" @click="exportScope = 'year'">📆 รายปี</button>
                    <button type="button" :class="{ on: exportScope === 'all' }" @click="exportScope = 'all'">📂 ทั้งหมด</button>
                  </div>
                </div>

                <div v-if="exportScope === 'month'" class="cxm-f">
                  <label>เลือกเดือนที่ต้องการ Export</label>
                  <input v-model="exportMonth" type="month" class="cxm-in" />
                </div>
                <div v-else-if="exportScope === 'year'" class="cxm-f">
                  <label>เลือกปีที่ต้องการ Export</label>
                  <select v-model="exportYear" class="cxm-in">
                    <option v-for="y in availableYears" :key="y" :value="y">ปี พ.ศ. {{ Number(y) + 543 }} (ค.ศ. {{ y }})</option>
                  </select>
                </div>
                <p v-else class="cxm-note">ℹ️ ระบบจะส่งออกรายการบัญชีทั้งหมดในระบบ ({{ transactions.length }} รายการ)</p>

                <div class="cxm-sum">
                  <div class="cxm-sum-top">
                    <strong>{{ exportPeriodLabel }}</strong>
                    <span :class="{ empty: exportTransactions.length === 0 }">{{ exportTransactions.length }} รายการ</span>
                  </div>
                  <div class="cxm-sum-grid">
                    <div><small>รายรับรวม</small><b class="in">+{{ formatCurrency(exportTotalIncome) }}</b></div>
                    <div><small>รายจ่ายรวม</small><b class="out">−{{ formatCurrency(exportTotalExpense) }}</b></div>
                    <div><small>คงเหลือสุทธิ</small><b :class="exportNetBalance >= 0 ? 'in' : 'out'">{{ formatCurrency(exportNetBalance) }}</b></div>
                  </div>
                </div>

                <div class="cxm-f">
                  <label>2. ดาวน์โหลดรูปแบบไฟล์</label>
                  <div class="cxm-files">
                    <button type="button" class="file-pdf" :disabled="isExporting || exportTransactions.length === 0" @click="exportToPDF">
                      <span>PDF</span>
                      <div><strong>รายงาน PDF (.pdf)</strong><small>ภาษาไทยคมชัด ตารางสวยงามพร้อมสรุปยอด</small></div>
                      <em><i v-if="isExporting" class="cxm-spin"></i>โหลด</em>
                    </button>
                    <button type="button" class="file-xls" :disabled="isExporting || exportTransactions.length === 0" @click="exportToExcel">
                      <span>XLS</span>
                      <div><strong>Excel (.xlsx)</strong><small>ไฟล์สเปรดชีตพร้อมตารางและสรุปผล</small></div>
                      <em><i v-if="isExporting" class="cxm-spin"></i>โหลด</em>
                    </button>
                    <button type="button" class="file-csv" :disabled="isExporting || exportTransactions.length === 0" @click="exportToCSV">
                      <span>CSV</span>
                      <div><strong>CSV (.csv)</strong><small>UTF-8 with BOM รองรับ Excel/Sheets</small></div>
                      <em><i v-if="isExporting" class="cxm-spin"></i>โหลด</em>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Manage Books Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div v-if="isManageBooksModalOpen" class="cxm-overlay" @click.self="isManageBooksModalOpen = false">
          <Transition name="modal">
            <div v-if="isManageBooksModalOpen" class="cxm" role="dialog" aria-modal="true">
              <header class="cxm-head">
                <span class="cxm-badge">📚</span>
                <div class="cxm-head-txt">
                  <h3>จัดการสมุดบัญชี</h3>
                  <p>แยกกระเป๋าเงินและสมุดรายรับ-รายจ่ายตามการใช้งาน</p>
                </div>
                <button type="button" class="cxm-x" aria-label="ปิด" @click="isManageBooksModalOpen = false">✕</button>
              </header>

              <div class="cxm-body">
                <div class="cxm-bar">
                  <span>สมุดทั้งหมด {{ books.length }} เล่ม</span>
                  <button type="button" class="cxm-btn cxm-btn--main cxm-btn--sm" @click="openCreateBookModal">＋ เพิ่มสมุดใหม่</button>
                </div>

                <ul class="cxm-books">
                  <li v-for="b in books" :key="b.id" :style="{ '--bk': b.color || 'var(--brand)' }">
                    <span class="cxm-book-ico">{{ b.icon || '💼' }}</span>
                    <div>
                      <strong>{{ b.name }}<em v-if="b.isDefault">สมุดหลัก</em></strong>
                      <small>สร้างเมื่อ {{ formatDate(b.createdAt) }}</small>
                    </div>
                    <div class="cxm-book-tools">
                      <button type="button" class="cxm-btn cxm-btn--sm" @click="openEditBookModal(b)">แก้ไข</button>
                      <button v-if="books.length > 1" type="button" class="cxm-btn cxm-btn--danger cxm-btn--sm" @click="handleDeleteBook(b)">ลบ</button>
                    </div>
                  </li>
                </ul>

                <p class="cxm-note">💡 สมุดบัญชีช่วยแยกประวัติรายรับ-รายจ่าย เช่น การใช้จ่ายส่วนตัว และ ธุรกิจ/งานฟรีแลนซ์ หากลบสมุด รายการข้างในจะถูกย้ายไปยังสมุดหลักโดยอัตโนมัติ</p>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Create/Edit Book Form Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div v-if="isBookFormModalOpen" class="cxm-overlay cxm-overlay--top" @click.self="isBookFormModalOpen = false">
          <Transition name="modal">
            <div v-if="isBookFormModalOpen" class="cxm cxm--book" :style="{ '--ac': bookForm.color }" role="dialog" aria-modal="true">
              <header class="cxm-head">
                <span class="cxm-badge">{{ bookForm.icon }}</span>
                <div class="cxm-head-txt">
                  <h3>{{ editingBookId ? 'แก้ไขสมุดบัญชี' : 'เพิ่มสมุดบัญชีใหม่' }}</h3>
                  <p>กำหนดชื่อ ไอคอน และสีประจำสมุด</p>
                </div>
                <button type="button" class="cxm-x" aria-label="ปิด" @click="isBookFormModalOpen = false">✕</button>
              </header>

              <form class="cxm-form" @submit.prevent="submitBookForm">
                <div class="cxm-body">
                  <div class="cxm-f">
                    <label>ชื่อสมุดบัญชี <i>*</i></label>
                    <input v-model="bookForm.name" type="text" placeholder="เช่น สมุดส่วนตัว, งานฟรีแลนซ์, ท่องเที่ยว" required maxlength="50" class="cxm-in" />
                  </div>

                  <div class="cxm-f">
                    <label>ไอคอนประจำสมุด</label>
                    <div class="cxm-icons">
                      <button v-for="icon in BOOK_ICON_PRESETS" :key="icon" type="button" :class="{ on: bookForm.icon === icon }" @click="bookForm.icon = icon">{{ icon }}</button>
                    </div>
                  </div>

                  <div class="cxm-f">
                    <label>สีประจำสมุด</label>
                    <div class="cxm-colors">
                      <button
                        v-for="color in BOOK_COLOR_PRESETS"
                        :key="color"
                        type="button"
                        :class="{ on: bookForm.color === color }"
                        :style="{ backgroundColor: color }"
                        :aria-label="color"
                        @click="bookForm.color = color"
                      >{{ bookForm.color === color ? '✓' : '' }}</button>
                    </div>
                  </div>

                  <label class="cxm-switch">
                    <span>
                      <strong>ตั้งเป็นสมุดหลัก (Default)</strong>
                      <small>เมื่อบันทึกรายการใหม่จะเลือกสมุดนี้เป็นค่าเริ่มต้น</small>
                    </span>
                    <input v-model="bookForm.isDefault" type="checkbox" />
                    <i></i>
                  </label>
                </div>

                <footer class="cxm-foot">
                  <button type="button" class="cxm-btn" @click="isBookFormModalOpen = false">ยกเลิก</button>
                  <button type="submit" class="cxm-btn cxm-btn--main" :disabled="isSubmittingBook">
                    <span v-if="isSubmittingBook" class="cxm-spin"></span>
                    {{ editingBookId ? 'บันทึกการแก้ไข' : 'สร้างสมุด' }}
                  </button>
                </footer>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </AppTabsLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch, nextTick } from 'vue'
import { getTodayTH, getThisMonthTH } from '~/utils/date'
import { useFinanceBooks, BOOK_COLOR_PRESETS, BOOK_ICON_PRESETS, type FinanceBook } from '~/composables/useFinanceBooks'

type TransactionType = 'income' | 'expense'

type TransactionRow = {
  id: string
  user_id: string
  book_id?: string | null
  entry_date: string
  type: TransactionType
  category: string | null
  description: string | null
  amount: number
  created_at: string
}

definePageMeta({ middleware: 'auth' })
useHead({ title: 'รายรับรายจ่าย' })

const { apiFetch, userId } = useBackendApi()

// Multi-Book Finance System
const {
  books,
  isLoadingBooks,
  selectedBookId,
  selectedBook,
  defaultBook,
  fetchBooks,
  selectBook,
  createBook,
  updateBook,
  deleteBook,
} = useFinanceBooks()

const isManageBooksModalOpen = ref(false)
const isBookFormModalOpen = ref(false)
const editingBookId = ref<string | null>(null)
const isSubmittingBook = ref(false)
const bookForm = reactive({
  name: '',
  icon: '💼',
  color: '#8b5cf6',
  isDefault: false,
})

const getBookById = (bookId?: string | null) => {
  if (!bookId) return null
  return books.value.find(b => b.id === bookId) || null
}

const openManageBooksModal = () => {
  isManageBooksModalOpen.value = true
}

const openCreateBookModal = () => {
  editingBookId.value = null
  const randomIcon = BOOK_ICON_PRESETS[Math.floor(Math.random() * BOOK_ICON_PRESETS.length)] || '💼'
  const randomColor = BOOK_COLOR_PRESETS[Math.floor(Math.random() * BOOK_COLOR_PRESETS.length)] || '#8b5cf6'
  bookForm.name = ''
  bookForm.icon = randomIcon
  bookForm.color = randomColor
  bookForm.isDefault = books.value.length === 0
  isBookFormModalOpen.value = true
}

const openEditBookModal = (book: FinanceBook) => {
  editingBookId.value = book.id
  bookForm.name = book.name
  bookForm.icon = book.icon || '💼'
  bookForm.color = book.color || '#8b5cf6'
  bookForm.isDefault = book.isDefault
  isBookFormModalOpen.value = true
}

const submitBookForm = async () => {
  if (isSubmittingBook.value) return
  const { toastSuccess, toastError, toastWarning } = useAlert()
  if (!bookForm.name.trim()) {
    toastWarning('กรุณาระบุชื่อสมุดบัญชี')
    return
  }
  isSubmittingBook.value = true
  try {
    if (editingBookId.value) {
      await updateBook(editingBookId.value, {
        name: bookForm.name,
        icon: bookForm.icon,
        color: bookForm.color,
        isDefault: bookForm.isDefault,
      })
      toastSuccess('แก้ไขสมุดบัญชีสำเร็จ')
    } else {
      await createBook({
        name: bookForm.name,
        icon: bookForm.icon,
        color: bookForm.color,
        isDefault: bookForm.isDefault,
      })
      toastSuccess('สร้างสมุดบัญชีใหม่สำเร็จ')
    }
    isBookFormModalOpen.value = false
    await refreshData()
  } catch (err: any) {
    console.error('Save book error:', err)
    toastError(getApiErrorMessage(err, 'บันทึกสมุดบัญชีไม่สำเร็จ'))
  } finally {
    isSubmittingBook.value = false
  }
}

const handleDeleteBook = async (book: FinanceBook) => {
  const { confirmDelete, toastSuccess, toastError } = useAlert()
  const confirmed = await confirmDelete(
    `ลบสมุด "${book.name}"?`,
    'รายการที่อยู่ในสมุดนี้จะถูกย้ายไปยังสมุดหลักโดยอัตโนมัติ ข้อมูลจะไม่สูญหาย'
  )
  if (!confirmed) return
  try {
    await deleteBook(book.id)
    toastSuccess('ลบสมุดบัญชีและย้ายรายการสำเร็จ')
    await refreshData()
  } catch (err: any) {
    console.error('Delete book error:', err)
    toastError(getApiErrorMessage(err, 'ลบสมุดบัญชีไม่สำเร็จ'))
  }
}

const isLoading = ref(true)
const isSubmitting = ref(false)
const isEntryModalOpen = ref(false)
const isDeletingId = ref('')
const editingTransactionId = ref('')
const errorMessage = ref('')
const transactions = ref<TransactionRow[]>([])

// Sub-tabs: overview (calendar + due soon + categories), ledger (month list), recurring
type CashTab = 'overview' | 'ledger' | 'recurring'
const activeTab = ref<CashTab>('overview')
const tabs: Array<{ id: CashTab, label: string }> = [
  { id: 'overview', label: 'ภาพรวม' },
  { id: 'ledger', label: 'รายการ' },
  { id: 'recurring', label: 'รายจ่ายประจำ' },
]

// Every figure on the page is scoped to this month ('YYYY-MM').
const viewMonth = ref(getThisMonthTH())
const selectedDate = ref(getTodayTH())
const categoryView = ref<TransactionType>('expense')
const ledgerTypeFilter = ref<'all' | TransactionType>('all')
const isMoreMenuOpen = ref(false)
const moreMenuRef = ref<HTMLElement | null>(null)

const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']
const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const TH_WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

const pad2 = (n: number) => String(n).padStart(2, '0')
const parseYmd = (value: string) => {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y || 1970, (m || 1) - 1, d || 1)
}

const shiftMonth = (delta: number) => {
  const base = parseYmd(`${viewMonth.value}-01`)
  base.setMonth(base.getMonth() + delta)
  viewMonth.value = `${base.getFullYear()}-${pad2(base.getMonth() + 1)}`
}

const runMenuAction = (action: () => unknown) => {
  isMoreMenuOpen.value = false
  void action()
}

const form = reactive({
  entryDate: getTodayTH(),
  type: 'expense' as TransactionType,
  category: '',
  description: '',
  amount: '',
  bookId: '',
})

// Calculator feature for amount input
const calculatedAmount = ref<number | null>(null)
const calculatedRecurringAmount = ref<number | null>(null)

// Safe math expression evaluator
const evaluateMathExpression = (expr: string): number | null => {
  try {
    // Remove all whitespace
    const cleaned = expr.trim().replace(/\s+/g, '')

    // Allow only numbers and operators +, -, *, /, ., (, )
    if (!/^[\d+\-*/.()]+$/.test(cleaned)) {
      return null
    }

    // Prevent dangerous patterns
    if (cleaned.includes('**') || cleaned.length > 100) {
      return null
    }

    // Use Function constructor for safe evaluation (better than eval)
    const result = new Function('return ' + cleaned)()

    if (typeof result === 'number' && isFinite(result) && result >= 0) {
      return Math.round(result * 100) / 100 // Round to 2 decimals
    }
    return null
  } catch {
    return null
  }
}

// Watch for amount changes to show live calculation
watch(() => form.amount, (newVal) => {
  if (!newVal || newVal.trim() === '') {
    calculatedAmount.value = null
    return
  }

  // If it's already a simple number, no need to calculate
  const asNumber = Number(newVal)
  if (!isNaN(asNumber)) {
    calculatedAmount.value = null
    return
  }

  // Try to evaluate expression
  const result = evaluateMathExpression(newVal)
  calculatedAmount.value = result
})

const evaluateAmountExpression = () => {
  if (!form.amount || form.amount.trim() === '') return

  const asNumber = Number(form.amount)
  if (!isNaN(asNumber)) return // Already a number

  const result = evaluateMathExpression(form.amount)
  if (result !== null) {
    form.amount = String(result)
    calculatedAmount.value = null
  }
}

const evaluateRecurringAmountExpression = () => {
  if (!recurringForm.amount || String(recurringForm.amount).trim() === '') return

  const asNumber = Number(recurringForm.amount)
  if (!isNaN(asNumber)) return

  const result = evaluateMathExpression(String(recurringForm.amount))
  if (result !== null) {
    recurringForm.amount = String(result)
    calculatedRecurringAmount.value = null
  }
}

const applyCalculatedAmount = () => {
  if (calculatedAmount.value !== null) {
    form.amount = String(calculatedAmount.value)
    calculatedAmount.value = null
  }
}

const applyCalculatedRecurringAmount = () => {
  if (calculatedRecurringAmount.value !== null) {
    recurringForm.amount = String(calculatedRecurringAmount.value)
    calculatedRecurringAmount.value = null
  }
}

const formatCurrency = (amount: number) => new Intl.NumberFormat('th-TH', {
  style: 'currency', currency: 'THB', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(amount)

const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('th-TH', {
  day: '2-digit', month: 'short', year: 'numeric',
})

const formatMoney = (amount: number) => new Intl.NumberFormat('th-TH', {
  minimumFractionDigits: 0, maximumFractionDigits: 2,
}).format(Math.abs(amount))

const formatSigned = (amount: number) => `${amount < 0 ? '−' : amount > 0 ? '+' : ''}${formatMoney(amount)}`

// Short figure for calendar cells: 12,500 -> 12.5k
const formatCompact = (amount: number) => {
  if (amount >= 10_000) return `${(Math.round(amount / 100) / 10).toLocaleString('en-US')}k`
  return Math.round(amount).toLocaleString('en-US')
}

const formatDayLabel = (date: string) => {
  const d = parseYmd(date)
  return `${TH_WEEKDAYS[d.getDay()]}. ${d.getDate()} ${TH_MONTHS_SHORT[d.getMonth()]}`
}

const formatDueDate = (date: Date) => `${date.getDate()} ${TH_MONTHS_SHORT[date.getMonth()]}`

const monthLabel = computed(() => {
  const d = parseYmd(`${viewMonth.value}-01`)
  return `${TH_MONTHS[d.getMonth()]} ${d.getFullYear() + 543}`
})

const isCurrentMonth = computed(() => viewMonth.value === getThisMonthTH())

const monthTransactions = computed(() => transactions.value.filter(i => i.entry_date.startsWith(viewMonth.value)))

const monthOpeningBalance = computed(() => {
  const cutoff = `${viewMonth.value}-01`
  return transactions.value
    .filter(t => t.entry_date < cutoff)
    .reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
})

const bookBalance = computed(() => transactions.value.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0))

// Summary card scope: the viewed month, or every transaction in the selected book(s).
const summaryScope = ref<'month' | 'all'>('month')
const summaryTransactions = computed(() => summaryScope.value === 'all' ? transactions.value : monthTransactions.value)

const sumByType = (items: TransactionRow[], type: TransactionType) => items.filter(i => i.type === type).reduce((s, i) => s + i.amount, 0)
const totalIncome = computed(() => sumByType(summaryTransactions.value, 'income'))
const totalExpense = computed(() => sumByType(summaryTransactions.value, 'expense'))
const remainingBalance = computed(() => totalIncome.value - totalExpense.value)
const overspentAmount = computed(() => Math.max(totalExpense.value - totalIncome.value, 0))

const formatPercent = (value: number) => new Intl.NumberFormat('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(value)

const expenseProgressPercent = computed(() => {
  if (totalIncome.value <= 0) return totalExpense.value > 0 ? 100 : 0
  return Math.min((totalExpense.value / totalIncome.value) * 100, 100)
})

const daysLeftInMonth = computed(() => {
  if (!isCurrentMonth.value) return 0
  const today = parseYmd(getTodayTH())
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  return lastDay - today.getDate()
})

const summaryCaption = computed(() => {
  const isMonth = summaryScope.value === 'month'
  const where = isMonth ? 'ในเดือนนี้' : 'ในสมุดนี้'
  if (totalIncome.value <= 0) {
    return totalExpense.value > 0 ? `มีรายจ่าย แต่ยังไม่มีรายรับ${where}` : `ยังไม่มีรายการ${where}`
  }
  let text = `ใช้ไป ${formatPercent((totalExpense.value / totalIncome.value) * 100)}% ของรายรับ${isMonth ? 'เดือนนี้' : 'ทั้งหมด'}`
  if (overspentAmount.value > 0) text += ` · เกินรายรับ ${formatMoney(overspentAmount.value)}`
  if (isMonth && isCurrentMonth.value) text += ` · เหลืออีก ${daysLeftInMonth.value} วัน`
  if (!isMonth) text += ` · ${summaryTransactions.value.length.toLocaleString('th-TH')} รายการ`
  return text
})

const isEditing = computed(() => Boolean(editingTransactionId.value))
const modalTitle = computed(() => isEditing.value ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่')
const modalSubtitle = computed(() => isEditing.value ? 'ปรับข้อมูลรายรับ/รายจ่าย' : 'บันทึกรายรับหรือรายจ่ายของแต่ละวัน')
const submitButtonText = computed(() => {
  if (isSubmitting.value) return isEditing.value ? 'กำลังบันทึก...' : 'กำลังบันทึก...'
  return isEditing.value ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'
})

// Category totals for the viewed month, largest first, with share of the month total.
const categoryRows = computed(() => {
  const type = categoryView.value
  const totals = monthTransactions.value
    .filter(i => i.type === type)
    .reduce<Record<string, number>>((acc, i) => {
      const key = i.category?.trim() || 'ไม่ระบุหมวดหมู่'
      acc[key] = (acc[key] || 0) + i.amount
      return acc
    }, {})
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1])
  const sum = sumByType(monthTransactions.value, type)
  const max = rows[0]?.[1] || 1
  return rows.map(([name, amount]) => ({
    name,
    amount,
    width: Math.max(2, (amount / max) * 100),
    pct: formatPercent(sum > 0 ? (amount / sum) * 100 : 0),
  }))
})

const categoryComboboxRef = ref<HTMLElement | null>(null)
const categorySearch = ref('')
const isCategoryDropdownOpen = ref(false)
const highlightedCategoryIndex = ref(0)

const categoriesByType = computed(() => {
  const cats = transactions.value
    .filter(i => i.type === form.type && i.category?.trim())
    .map(i => i.category as string)
  return [...new Set(cats)].sort((a, b) => a.localeCompare(b, 'th'))
})

const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase()
  if (!q) return categoriesByType.value
  return categoriesByType.value.filter(c => c.toLowerCase().includes(q))
})

const categoryExactMatch = computed(() => {
  const q = categorySearch.value.trim().toLowerCase()
  return categoriesByType.value.some(c => c.toLowerCase() === q)
})

const selectCategory = (cat: string) => {
  form.category = cat
  categorySearch.value = cat
  isCategoryDropdownOpen.value = false
  highlightedCategoryIndex.value = 0
}

const navigateCategoryOption = (direction: number) => {
  const totalOptions = filteredCategories.value.length + (categorySearch.value.trim() && !categoryExactMatch.value ? 1 : 0)
  if (totalOptions === 0) return
  highlightedCategoryIndex.value = (highlightedCategoryIndex.value + direction + totalOptions) % totalOptions
}

const selectHighlightedCategory = () => {
  if (!isCategoryDropdownOpen.value) { isCategoryDropdownOpen.value = true; return }
  const idx = highlightedCategoryIndex.value
  if (idx < filteredCategories.value.length) {
    const cat = filteredCategories.value[idx]
    if (cat !== undefined) {
      selectCategory(cat)
    }
  } else if (categorySearch.value.trim() && !categoryExactMatch.value) {
    selectCategory(categorySearch.value.trim())
  }
}

const handleClickOutsideCombobox = (e: MouseEvent) => {
  if (isMoreMenuOpen.value && moreMenuRef.value && !moreMenuRef.value.contains(e.target as Node)) {
    isMoreMenuOpen.value = false
  }
  if (categoryComboboxRef.value && !categoryComboboxRef.value.contains(e.target as Node)) {
    isCategoryDropdownOpen.value = false
    // If user typed something but didn't select, commit what they typed
    if (categorySearch.value.trim()) {
      form.category = categorySearch.value.trim()
    }
  }
}

watch(categorySearch, () => {
  highlightedCategoryIndex.value = 0
  if (!isCategoryDropdownOpen.value) isCategoryDropdownOpen.value = true
})

watch(() => form.type, () => {
  form.category = ''
  categorySearch.value = ''
  isCategoryDropdownOpen.value = false
}, { flush: 'sync' })

// Group the viewed month by day with opening/closing balances carried from earlier months.
type LedgerTransaction = TransactionRow & { runningBalance: number }
type LedgerDayGroup = {
  date: string
  items: LedgerTransaction[]
  totalIncome: number
  totalExpense: number
  balance: number
  openingBalance: number
  closingBalance: number
}

const monthLedger = computed<LedgerDayGroup[]>(() => {
  const grouped = monthTransactions.value.reduce<Record<string, TransactionRow[]>>((acc, item) => {
    const dayItems = acc[item.entry_date] ?? []
    dayItems.push(item)
    acc[item.entry_date] = dayItems
    return acc
  }, {})

  let runningBalance = monthOpeningBalance.value
  return Object.keys(grouped)
    .sort((a, b) => a.localeCompare(b))
    .map((date) => {
      const dayItems = [...(grouped[date] ?? [])].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      const dayIncome = dayItems.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0)
      const dayExpense = dayItems.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0)
      const openingBalance = runningBalance
      const items = dayItems.map((item) => {
        runningBalance += item.type === 'income' ? item.amount : -item.amount
        return { ...item, runningBalance }
      })
      return {
        date,
        items,
        totalIncome: dayIncome,
        totalExpense: dayExpense,
        balance: dayIncome - dayExpense,
        openingBalance,
        closingBalance: runningBalance,
      }
    })
})

const ledgerByDate = computed(() => Object.fromEntries(monthLedger.value.map(group => [group.date, group])) as Record<string, LedgerDayGroup>)

// Newest day first; the type filter hides rows but keeps each day's real totals.
const visibleLedger = computed(() => {
  const filter = ledgerTypeFilter.value
  return [...monthLedger.value]
    .reverse()
    .map(group => ({ ...group, items: filter === 'all' ? group.items : group.items.filter(i => i.type === filter) }))
    .filter(group => group.items.length > 0)
})

/* ---------------- Calendar ---------------- */

const daysInViewMonth = computed(() => {
  const d = parseYmd(`${viewMonth.value}-01`)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
})

// Recurring expenses still unpaid in the viewed month. Paying one moves its
// startDate past the due day, so it drops off the calendar automatically.
const recurringDueByDate = computed(() => {
  const map: Record<string, BackendRecurringExpense[]> = {}
  for (const r of recurringExpenses.value) {
    const day = Math.min(Math.max(1, r.dayOfMonthDue || 1), daysInViewMonth.value)
    const date = `${viewMonth.value}-${pad2(day)}`
    const start = r.startDate ? r.startDate.slice(0, 10) : ''
    const end = r.endDate ? r.endDate.slice(0, 10) : ''
    if (start && date < start) continue
    if (!r.isIndefinite && end && date > end) continue
    ;(map[date] ||= []).push(r)
  }
  return map
})

type CalendarCell = {
  date: string
  day: number
  income: number
  expense: number
  level: number
  dueCount: number
  isToday: boolean
  isFuture: boolean
  ariaLabel: string
}

const calendarCells = computed<Array<CalendarCell | null>>(() => {
  const first = parseYmd(`${viewMonth.value}-01`)
  const today = getTodayTH()
  const maxExpense = Math.max(0, ...monthLedger.value.map(g => g.totalExpense))
  const cells: Array<CalendarCell | null> = Array.from({ length: first.getDay() }, () => null)

  for (let day = 1; day <= daysInViewMonth.value; day++) {
    const date = `${viewMonth.value}-${pad2(day)}`
    const group = ledgerByDate.value[date]
    const expense = group?.totalExpense ?? 0
    const income = group?.totalIncome ?? 0
    const dueCount = recurringDueByDate.value[date]?.length ?? 0
    const ratio = maxExpense > 0 ? expense / maxExpense : 0
    const level = expense <= 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4
    const parts = [`${day} ${TH_MONTHS[first.getMonth()]}`]
    if (expense) parts.push(`จ่าย ${formatMoney(expense)} บาท`)
    if (income) parts.push(`รับ ${formatMoney(income)} บาท`)
    if (dueCount) parts.push(`ครบกำหนดรายจ่ายประจำ ${dueCount} รายการ`)
    cells.push({ date, day, income, expense, level, dueCount, isToday: date === today, isFuture: date > today, ariaLabel: parts.join(', ') })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
})

const defaultSelectedDate = () => {
  if (isCurrentMonth.value) return getTodayTH()
  const days = monthLedger.value
  return days.length ? days[days.length - 1]!.date : `${viewMonth.value}-01`
}

watch(viewMonth, () => {
  selectedDate.value = defaultSelectedDate()
})

const selectedDay = computed(() => ledgerByDate.value[selectedDate.value] || null)
const selectedDues = computed(() => recurringDueByDate.value[selectedDate.value] || [])
const selectedDateLabel = computed(() => `${formatDayLabel(selectedDate.value)}${selectedDate.value === getTodayTH() ? ' · วันนี้' : ''}`)

const resetForm = () => {
  form.entryDate = getTodayTH()
  form.type = 'expense'
  form.category = ''
  form.description = ''
  form.amount = ''
  editingTransactionId.value = ''
  categorySearch.value = ''
  isCategoryDropdownOpen.value = false
}

type BackendTransaction = {
  id: string
  userId: string
  bookId?: string | null
  type: string
  amount: number
  category: string | null
  transactionDate: string
  note: string | null
}

const normalizeRows = (rows: BackendTransaction[]): TransactionRow[] => rows.map(row => ({
  id: String(row.id), user_id: String(row.userId), book_id: row.bookId ? String(row.bookId) : null, entry_date: String(row.transactionDate).slice(0, 10),
  type: row.type === 'income' ? 'income' : 'expense',
  category: typeof row.category === 'string' ? row.category : null,
  description: typeof row.note === 'string' ? row.note : null,
  amount: Number(row.amount || 0), created_at: String(row.transactionDate || ''),
}))

const openAddTransactionModal = (date?: string) => {
  resetForm()
  if (typeof date === 'string' && date) form.entryDate = date
  form.bookId = selectedBookId.value !== 'all' ? selectedBookId.value : (defaultBook.value?.id || books.value[0]?.id || '')
  isEntryModalOpen.value = true
}

const openEditTransactionModal = (item: TransactionRow) => {
  editingTransactionId.value = item.id
  form.entryDate = item.entry_date
  form.type = item.type
  form.category = item.category || ''
  categorySearch.value = item.category || ''
  form.description = item.description || ''
  form.amount = String(item.amount)
  form.bookId = item.book_id || (defaultBook.value?.id || books.value[0]?.id || '')
  errorMessage.value = ''
  isCategoryDropdownOpen.value = false
  isEntryModalOpen.value = true
}

const getApiErrorMessage = (error: any, fallback: string) => error?.data?.message || error?.message || fallback

const loadTransactions = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    if (!userId.value) return
    const query = selectedBookId.value && selectedBookId.value !== 'all' ? `?bookId=${selectedBookId.value}` : ''
    const data = await apiFetch<BackendTransaction[]>(`/api/Finance/${userId.value}${query}`)
    const sorted = [...data].sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
    transactions.value = normalizeRows(sorted)
  } catch (error: any) {
    console.error('Load transactions error:', error)
    errorMessage.value = getApiErrorMessage(error, 'โหลดข้อมูลไม่สำเร็จ')
  } finally {
    isLoading.value = false
  }
}

const submitTransaction = async () => {
  if (isSubmitting.value) return
  const { toastSuccess, toastError, toastWarning } = useAlert()
  const amount = Math.abs(Number(form.amount))
  if (!form.entryDate) { toastWarning('กรุณาเลือกวันที่'); return }
  if (!Number.isFinite(amount) || amount <= 0) { toastWarning('กรุณาระบุจำนวนเงินให้ถูกต้อง'); return }
  isSubmitting.value = true
  errorMessage.value = ''
  try {
    if (!userId.value) return
    const targetBookId = form.bookId || (selectedBookId.value !== 'all' ? selectedBookId.value : (defaultBook.value?.id || null))
    const body = {
      userId: userId.value,
      bookId: targetBookId,
      type: form.type,
      amount,
      category: form.category.trim() || 'ทั่วไป',
      transactionDate: form.entryDate ? `${form.entryDate}T00:00:00.000Z` : new Date().toISOString(),
      note: form.description.trim() || null,
    }
    if (isEditing.value) {
      await apiFetch(`/api/Finance/${editingTransactionId.value}`, { method: 'PUT', body })
    } else {
      await apiFetch('/api/Finance', { method: 'POST', body })
    }
    toastSuccess(isEditing.value ? 'แก้ไขรายการสำเร็จ' : 'เพิ่มรายการสำเร็จ')
    isEntryModalOpen.value = false
    resetForm()
    await loadTransactions()
  } catch (error: any) {
    console.error('Save transaction error:', error)
    const msg = getApiErrorMessage(error, 'บันทึกรายการไม่สำเร็จ')
    errorMessage.value = msg
    toastError(msg)
  } finally {
    isSubmitting.value = false
  }
}

const deleteTransaction = async (transactionId: string) => {
  if (!transactionId || isDeletingId.value) return
  const { confirmDelete, confirmAction, toastSuccess, toastError } = useAlert()
  const targetTx = transactions.value.find(i => i.id === transactionId)

  let rollbackRecurringItem: BackendRecurringExpense | null = null
  if (targetTx && targetTx.description?.startsWith('ชำระรายจ่ายประจำ: ')) {
    const title = targetTx.description.replace('ชำระรายจ่ายประจำ: ', '').trim()
    rollbackRecurringItem = recurringExpenses.value.find(r => r.title.trim() === title || targetTx.description?.includes(r.title)) || null
  }

  let shouldRollbackRecurring = false

  if (rollbackRecurringItem) {
    const choice = import.meta.client ? await confirmAction(
      `ยกเลิกชำระ ${rollbackRecurringItem.title}?`,
      `รายการนี้เป็นรายการชำระรายจ่ายประจำ ระบบจะลบรายการนี้และย้อนวันกำหนดจ่ายของรายจ่ายประจำกลับมา 1 รอบ`,
      'ใช่, ลบและย้อนรอบจ่าย'
    ) : true
    if (!choice) return
    shouldRollbackRecurring = true
  } else {
    const shouldDelete = import.meta.client ? await confirmDelete('ยืนยันการลบรายการนี้?', 'สรุปยอดเงินจะถูกคำนวณใหม่') : true
    if (!shouldDelete) return
  }

  isDeletingId.value = transactionId
  errorMessage.value = ''
  try {
    await apiFetch(`/api/Finance/${transactionId}`, { method: 'DELETE' })
    transactions.value = transactions.value.filter(i => i.id !== transactionId)

    if (shouldRollbackRecurring && rollbackRecurringItem) {
      const parsed = new Date(rollbackRecurringItem.startDate)
      const currentStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
      currentStart.setMonth(currentStart.getMonth() - 1)

      const y = currentStart.getFullYear()
      const m = String(currentStart.getMonth() + 1).padStart(2, '0')
      const d = String(currentStart.getDate()).padStart(2, '0')

      const updatedBody = {
        ...rollbackRecurringItem,
        startDate: `${y}-${m}-${d}T00:00:00`,
      }
      await apiFetch(`/api/Finance/recurring/${rollbackRecurringItem.id}`, { method: 'PUT', body: updatedBody })
      await loadRecurringExpenses()
    }

    if (editingTransactionId.value === transactionId) { isEntryModalOpen.value = false; resetForm() }
    toastSuccess(shouldRollbackRecurring ? 'ลบรายการและย้อนรอบจ่ายประจำสำเร็จ' : 'ลบรายการสำเร็จ')
    await loadTransactions()
  } catch (error: any) {
    console.error('Delete transaction error:', error)
    const msg = getApiErrorMessage(error, 'ลบรายการไม่สำเร็จ')
    errorMessage.value = msg
    toastError(msg)
  } finally {
    isDeletingId.value = ''
  }
}

export interface BackendRecurringExpense {
  id: string
  userId: string
  bookId?: string | null
  title: string
  amount: number
  category: string
  startDate: string
  endDate?: string | null
  isIndefinite: boolean
  dayOfMonthDue: number
}

const formatShortDate = (dStr: string) => {
  if (!dStr) return ''
  const d = new Date(dStr)
  if (isNaN(d.getTime())) return dStr
  const day = d.getDate()
  const month = d.getMonth() + 1
  const yearBE = d.getFullYear() + 543
  return `${day}/${month}/${yearBE}`
}

const calculateNextDue = (r: { dayOfMonthDue?: number; startDate?: string }) => {
  const day = r.dayOfMonthDue ?? 1
  const now = new Date()
  const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const firstOfThisMonth = new Date(todayOnly.getFullYear(), todayOnly.getMonth(), 1)

  let startDate = todayOnly
  if (r.startDate) {
    const parsed = new Date(r.startDate)
    if (!isNaN(parsed.getTime())) {
      startDate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
    }
  }

  const searchFrom = startDate > firstOfThisMonth ? startDate : firstOfThisMonth

  const dueDateFor = (y: number, m: number) => {
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    const clampedDay = Math.min(Math.max(1, day), daysInMonth)
    return new Date(y, m, clampedDay)
  }

  let nextDue = dueDateFor(searchFrom.getFullYear(), searchFrom.getMonth())
  if (nextDue.getTime() < searchFrom.getTime()) {
    const nextMonth = searchFrom.getMonth() === 11 ? 0 : searchFrom.getMonth() + 1
    const nextYear = searchFrom.getMonth() === 11 ? searchFrom.getFullYear() + 1 : searchFrom.getFullYear()
    nextDue = dueDateFor(nextYear, nextMonth)
  }
  return nextDue
}

const getDueInfo = (r: BackendRecurringExpense) => {
  // Use forceRecurringUpdate to trigger reactive updates
  forceRecurringUpdate.value // Access to make it reactive

  const nextDue = calculateNextDue(r)
  const now = new Date()
  const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dueOnly = new Date(nextDue.getFullYear(), nextDue.getMonth(), nextDue.getDate())

  const diffTime = dueOnly.getTime() - todayOnly.getTime()
  const daysUntil = Math.round(diffTime / (1000 * 3600 * 24))

  let label = `อีก ${daysUntil} วัน`
  if (daysUntil < 0) label = `เลยกำหนด ${Math.abs(daysUntil)} วัน`
  else if (daysUntil === 0) label = 'ครบกำหนดวันนี้'
  else if (daysUntil === 1) label = 'พรุ่งนี้'

  const tone: 'late' | 'soon' | 'normal' = daysUntil <= 0 ? 'late' : daysUntil <= 3 ? 'soon' : 'normal'

  return { nextDue, daysUntil, label, tone }
}

const recurringExpenses = ref<BackendRecurringExpense[]>([])
const isLoadingRecurring = ref(false)
const isPayingRecurringId = ref('')
const isRecurringModalOpen = ref(false)
const editingRecurringId = ref('')
const isSubmittingRecurring = ref(false)
const isDeletingRecurring = ref(false)

// Timer for countdown updates
let recurringCountdownTimer: ReturnType<typeof setInterval> | null = null
const forceRecurringUpdate = ref(0) // Trigger for reactive updates

const isExportModalOpen = ref(false)
const exportScope = ref<'month' | 'year' | 'all'>('month')
const exportMonth = ref(getThisMonthTH())
const exportYear = ref(String(new Date().getFullYear()))
const isExporting = ref(false)

const recurringForm = reactive({
  title: '',
  amount: '',
  category: 'ค่าใช้จ่ายประจำ',
  dayOfMonthDue: 1,
  startDate: getTodayTH(),
  isIndefinite: true,
  endDate: '',
  bookId: '',
})

// Watch for recurring amount changes to show live calculation
watch(() => recurringForm.amount, (newVal) => {
  if (!newVal || String(newVal).trim() === '') {
    calculatedRecurringAmount.value = null
    return
  }

  const asNumber = Number(newVal)
  if (!isNaN(asNumber)) {
    calculatedRecurringAmount.value = null
    return
  }

  const result = evaluateMathExpression(String(newVal))
  calculatedRecurringAmount.value = result
})

const fixedRecurringExpenses = computed(() => {
  return recurringExpenses.value.filter(r => !r.isIndefinite && r.endDate)
})
const indefiniteRecurringExpenses = computed(() => {
  return recurringExpenses.value.filter(r => r.isIndefinite || !r.endDate)
})

const recurringTotalMonthly = computed(() => recurringExpenses.value.reduce((s, r) => s + r.amount, 0))

// All recurring items ordered by how soon they are due (overdue first).
const recurringSorted = computed(() => [...recurringExpenses.value]
  .map(r => ({ r, info: getDueInfo(r) }))
  .sort((a, b) => a.info.daysUntil - b.info.daysUntil))

const dueSoon = computed(() => recurringSorted.value.filter(x => x.info.daysUntil <= 7))
const recurringDueSoonCount = computed(() => recurringSorted.value.filter(x => x.info.daysUntil <= 3).length)

const loadRecurringExpenses = async () => {
  isLoadingRecurring.value = true
  try {
    if (!userId.value) return
    const query = selectedBookId.value && selectedBookId.value !== 'all' ? `?bookId=${selectedBookId.value}` : ''
    const data = await apiFetch<BackendRecurringExpense[]>(`/api/Finance/recurring/${userId.value}${query}`)
    recurringExpenses.value = data || []
  } catch (error: any) {
    console.error('Load recurring expenses error:', error)
  } finally {
    isLoadingRecurring.value = false
  }
}

const openAddRecurringModal = () => {
  editingRecurringId.value = ''
  recurringForm.title = ''
  recurringForm.amount = ''
  recurringForm.category = 'ค่าใช้จ่ายประจำ'
  recurringForm.dayOfMonthDue = 1
  recurringForm.startDate = getTodayTH()
  recurringForm.isIndefinite = true
  recurringForm.endDate = ''
  recurringForm.bookId = selectedBookId.value !== 'all' ? selectedBookId.value : (defaultBook.value?.id || books.value[0]?.id || '')
  isRecurringModalOpen.value = true
}

const openEditRecurringModal = (item: BackendRecurringExpense) => {
  editingRecurringId.value = item.id
  recurringForm.title = item.title
  recurringForm.amount = String(item.amount)
  recurringForm.category = item.category || 'ค่าใช้จ่ายประจำ'
  recurringForm.dayOfMonthDue = item.dayOfMonthDue || 1
  recurringForm.startDate = item.startDate ? item.startDate.slice(0, 10) : getTodayTH()
  recurringForm.isIndefinite = item.isIndefinite
  recurringForm.endDate = item.endDate ? item.endDate.slice(0, 10) : ''
  recurringForm.bookId = item.bookId || (defaultBook.value?.id || books.value[0]?.id || '')
  isRecurringModalOpen.value = true
}

const submitRecurring = async () => {
  if (isSubmittingRecurring.value) return
  const { toastSuccess, toastError, toastWarning } = useAlert()
  if (!recurringForm.title.trim()) { toastWarning('กรุณาระบุชื่อรายการ'); return }
  const amount = Math.abs(Number(recurringForm.amount))
  if (!Number.isFinite(amount) || amount <= 0) { toastWarning('กรุณาระบุจำนวนเงินให้ถูกต้อง'); return }

  isSubmittingRecurring.value = true
  try {
    const targetBookId = recurringForm.bookId || (selectedBookId.value !== 'all' ? selectedBookId.value : (defaultBook.value?.id || null))
    const body = {
      userId: userId.value,
      bookId: targetBookId,
      title: recurringForm.title.trim(),
      amount,
      category: recurringForm.category.trim() || 'ค่าใช้จ่ายประจำ',
      dayOfMonthDue: Number(recurringForm.dayOfMonthDue) || 1,
      startDate: recurringForm.startDate ? `${recurringForm.startDate}T00:00:00.000Z` : new Date().toISOString(),
      isIndefinite: recurringForm.isIndefinite,
      endDate: (!recurringForm.isIndefinite && recurringForm.endDate) ? `${recurringForm.endDate}T23:59:59.000Z` : null,
    }

    if (editingRecurringId.value) {
      await apiFetch(`/api/Finance/recurring/${editingRecurringId.value}`, { method: 'PUT', body })
      toastSuccess('แก้ไขรายจ่ายประจำสำเร็จ')
    } else {
      await apiFetch('/api/Finance/recurring', { method: 'POST', body })
      toastSuccess('เพิ่มรายจ่ายประจำสำเร็จ')
    }
    isRecurringModalOpen.value = false
    await loadRecurringExpenses()
  } catch (error: any) {
    console.error('Save recurring error:', error)
    toastError(getApiErrorMessage(error, 'บันทึกรายจ่ายประจำไม่สำเร็จ'))
  } finally {
    isSubmittingRecurring.value = false
  }
}

const deleteRecurring = async () => {
  if (!editingRecurringId.value || isDeletingRecurring.value) return
  const { confirmDelete, toastSuccess, toastError } = useAlert()
  const shouldDelete = import.meta.client ? await confirmDelete('ยืนยันการลบรายจ่ายประจำนี้?', '') : true
  if (!shouldDelete) return
  isDeletingRecurring.value = true
  try {
    await apiFetch(`/api/Finance/recurring/${editingRecurringId.value}`, { method: 'DELETE' })
    toastSuccess('ลบรายจ่ายประจำสำเร็จ')
    isRecurringModalOpen.value = false
    await loadRecurringExpenses()
  } catch (error: any) {
    console.error('Delete recurring error:', error)
    toastError(getApiErrorMessage(error, 'ลบรายการไม่สำเร็จ'))
  } finally {
    isDeletingRecurring.value = false
  }
}

const payRecurring = async (item: BackendRecurringExpense) => {
  if (isPayingRecurringId.value) return
  const { confirmAction, toastSuccess, toastError } = useAlert()
  const shouldPay = import.meta.client ? await confirmAction(
    `ยืนยันชำระ ${item.title}?`,
    `ยอดเงิน ฿${item.amount.toLocaleString()} จะถูกบันทึกในรายการจ่าย และขยับวันชำระไปรอบถัดไป`,
    'ชำระเงินเรียบร้อย'
  ) : true
  if (!shouldPay) return

  isPayingRecurringId.value = item.id
  try {
    const currentNextDue = calculateNextDue(item)
    // 1. Record expense transaction
    const bodyTx = {
      userId: userId.value,
      bookId: item.bookId || (defaultBook.value?.id || null),
      type: 'expense',
      amount: item.amount,
      category: item.category || 'ค่าใช้จ่ายประจำ',
      transactionDate: new Date().toISOString(),
      note: `ชำระรายจ่ายประจำ: ${item.title}`,
    }
    await apiFetch('/api/Finance', { method: 'POST', body: bodyTx })

    // 2. Advance startDate to day after current next due
    const newStartDate = new Date(currentNextDue)
    newStartDate.setDate(newStartDate.getDate() + 1)

    const y = newStartDate.getFullYear()
    const m = String(newStartDate.getMonth() + 1).padStart(2, '0')
    const d = String(newStartDate.getDate()).padStart(2, '0')

    const bodyRecurring = {
      ...item,
      startDate: `${y}-${m}-${d}T00:00:00`,
    }
    await apiFetch(`/api/Finance/recurring/${item.id}`, { method: 'PUT', body: bodyRecurring })

    toastSuccess(`บันทึกรายจ่าย ฿${item.amount.toLocaleString()} เรียบร้อยแล้ว`)
    await Promise.all([loadTransactions(), loadRecurringExpenses()])
  } catch (error: any) {
    console.error('Pay recurring error:', error)
    toastError(getApiErrorMessage(error, 'เกิดข้อผิดพลาดในการชำระรายจ่ายประจำ'))
  } finally {
    isPayingRecurringId.value = ''
  }
}

const refreshData = async () => {
  await Promise.all([
    fetchBooks(),
    loadTransactions(),
    loadRecurringExpenses(),
  ])
}

watch(selectedBookId, () => {
  loadTransactions()
  loadRecurringExpenses()
})

onMounted(async () => {
  await fetchBooks()
  loadTransactions()
  loadRecurringExpenses()
  document.addEventListener('mousedown', handleClickOutsideCombobox)

  // Re-evaluate due dates once a minute so "today / overdue" flips over at midnight
  recurringCountdownTimer = setInterval(() => {
    if (recurringExpenses.value.length > 0) {
      forceRecurringUpdate.value++
    }
  }, 60_000)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutsideCombobox)

  // Clear countdown timer
  if (recurringCountdownTimer) {
    clearInterval(recurringCountdownTimer)
    recurringCountdownTimer = null
  }
})

const availableYears = computed(() => {
  const years = new Set<string>()
  const currentYear = String(new Date().getFullYear())
  years.add(currentYear)
  for (const t of transactions.value) {
    if (t.entry_date && t.entry_date.length >= 4) {
      years.add(t.entry_date.slice(0, 4))
    }
  }
  return [...years].sort((a, b) => b.localeCompare(a))
})

const exportTransactions = computed(() => {
  if (exportScope.value === 'month') {
    return transactions.value.filter(t => t.entry_date.startsWith(exportMonth.value))
  }
  if (exportScope.value === 'year') {
    return transactions.value.filter(t => t.entry_date.startsWith(exportYear.value))
  }
  return transactions.value
})

const exportOpeningBalance = computed(() => {
  let cutoffDate = ''
  if (exportScope.value === 'month') {
    cutoffDate = `${exportMonth.value}-01`
  } else if (exportScope.value === 'year') {
    cutoffDate = `${exportYear.value}-01-01`
  }
  if (!cutoffDate) return 0

  const previousTransactions = transactions.value.filter(t => t.entry_date < cutoffDate)
  let balance = 0
  for (const tx of previousTransactions) {
    if (tx.type === 'income') balance += tx.amount
    else balance -= tx.amount
  }
  return balance
})

const exportTotalIncome = computed(() => exportTransactions.value.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0))
const exportTotalExpense = computed(() => exportTransactions.value.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0))
const exportNetBalance = computed(() => exportTotalIncome.value - exportTotalExpense.value)

const exportPeriodLabel = computed(() => {
  if (exportScope.value === 'month') {
    const [yearStr, monthStr] = exportMonth.value.split('-')
    if (yearStr && monthStr) {
      const year = Number(yearStr) + 543
      const monthNames = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ]
      const monthName = monthNames[Number(monthStr) - 1] || ''
      return `ประจำเดือน ${monthName} ${year}`
    }
    return `ประจำเดือน ${exportMonth.value}`
  }
  if (exportScope.value === 'year') {
    const year = Number(exportYear.value) + 543
    return `ประจำปี ${year}`
  }
  return 'ข้อมูลทั้งหมดทุกช่วงเวลา'
})

const getExportFilenamePrefix = (ext: string) => {
  const now = new Date()
  const thaiYear = now.getFullYear() + 543
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  if (exportScope.value === 'month') {
    const [y, m] = exportMonth.value.split('-')
    const beYear = Number(y) + 543
    return `รายรับรายจ่าย_เดือน_${beYear}${m}.${ext}`
  }
  if (exportScope.value === 'year') {
    const beYear = Number(exportYear.value) + 543
    return `รายรับรายจ่าย_ปี_${beYear}.${ext}`
  }
  return `รายรับรายจ่าย_ทั้งหมด_${thaiYear}${month}${day}.${ext}`
}

const openExportModal = () => {
  exportMonth.value = viewMonth.value || getThisMonthTH()

  if (exportMonth.value) {
    const [y] = exportMonth.value.split('-')
    if (y) exportYear.value = y
  }

  isExportModalOpen.value = true
}

const exportToCSV = () => {
  const { toastSuccess, toastError } = useAlert()
  if (exportTransactions.value.length === 0) {
    toastError('ไม่มีข้อมูลให้ Export ในช่วงเวลาที่เลือก')
    return
  }

  isExporting.value = true
  try {
    const headers = ['วันที่', 'ประเภท', 'หมวดหมู่', 'รายละเอียด', 'จำนวนเงิน (บาท)', 'คงเหลือสะสม']
    const sortedTransactions = [...exportTransactions.value].sort((a, b) => a.entry_date.localeCompare(b.entry_date))

    let runningBalance = exportOpeningBalance.value
    const rows: string[][] = []

    if (exportOpeningBalance.value !== 0) {
      rows.push(['ยอดยกมา', '-', '-', 'ยอดยกมาจากงวดก่อนหน้า', '', exportOpeningBalance.value.toFixed(2)])
    }

    sortedTransactions.forEach(tx => {
      if (tx.type === 'income') runningBalance += tx.amount
      else runningBalance -= tx.amount

      rows.push([
        formatDate(tx.entry_date),
        tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
        tx.category || 'ไม่ระบุหมวดหมู่',
        tx.description || '-',
        (tx.type === 'income' ? tx.amount : -tx.amount).toFixed(2),
        runningBalance.toFixed(2)
      ])
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        const cellStr = String(cell)
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`
        }
        return cellStr
      }).join(','))
    ].join('\n')

    const BOM = '\uFEFF'
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
    const filename = getExportFilenamePrefix('csv')

    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toastSuccess(`Export CSV (${exportPeriodLabel.value}) สำเร็จ`)
      isExportModalOpen.value = false
    }
  } catch (error) {
    console.error('Export CSV error:', error)
    toastError('เกิดข้อผิดพลาดในการ Export CSV')
  } finally {
    isExporting.value = false
  }
}

const exportToExcel = async () => {
  const { toastSuccess, toastError } = useAlert()
  if (exportTransactions.value.length === 0) {
    toastError('ไม่มีข้อมูลให้ Export ในช่วงเวลาที่เลือก')
    return
  }

  isExporting.value = true
  try {
    const XLSX = await import('xlsx')
    const sortedTransactions = [...exportTransactions.value].sort((a, b) => a.entry_date.localeCompare(b.entry_date))

    let runningBalance = exportOpeningBalance.value
    const data: Array<Record<string, string | number>> = []

    if (exportOpeningBalance.value !== 0) {
      data.push({
        'วันที่': 'ยอดยกมา',
        'ประเภท': '-',
        'หมวดหมู่': '-',
        'รายละเอียด': 'ยอดยกมาจากงวดก่อนหน้า',
        'จำนวนเงิน (บาท)': '',
        'คงเหลือสะสม': exportOpeningBalance.value
      })
    }

    sortedTransactions.forEach(tx => {
      if (tx.type === 'income') runningBalance += tx.amount
      else runningBalance -= tx.amount

      data.push({
        'วันที่': formatDate(tx.entry_date),
        'ประเภท': tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
        'หมวดหมู่': tx.category || 'ไม่ระบุหมวดหมู่',
        'รายละเอียด': tx.description || '-',
        'จำนวนเงิน (บาท)': tx.type === 'income' ? tx.amount : -tx.amount,
        'คงเหลือสะสม': runningBalance
      })
    })

    // Summary at bottom
    data.push({})
    data.push({
      'วันที่': 'สรุปภาพรวม',
      'ประเภท': exportPeriodLabel.value,
      'หมวดหมู่': '',
      'รายละเอียด': '',
      'จำนวนเงิน (บาท)': '',
      'คงเหลือสะสม': ''
    })
    data.push({
      'วันที่': 'รายรับรวม (+)',
      'ประเภท': '',
      'หมวดหมู่': '',
      'รายละเอียด': '',
      'จำนวนเงิน (บาท)': exportTotalIncome.value,
      'คงเหลือสะสม': ''
    })
    data.push({
      'วันที่': 'รายจ่ายรวม (-)',
      'ประเภท': '',
      'หมวดหมู่': '',
      'รายละเอียด': '',
      'จำนวนเงิน (บาท)': exportTotalExpense.value,
      'คงเหลือสะสม': ''
    })
    data.push({
      'วันที่': 'คงเหลือสุทธิ',
      'ประเภท': '',
      'หมวดหมู่': '',
      'รายละเอียด': '',
      'จำนวนเงิน (บาท)': exportNetBalance.value,
      'คงเหลือสะสม': ''
    })

    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'รายรับรายจ่าย')

    ws['!cols'] = [
      { wch: 16 }, // วันที่
      { wch: 12 }, // ประเภท
      { wch: 22 }, // หมวดหมู่
      { wch: 34 }, // รายละเอียด
      { wch: 18 }, // จำนวนเงิน
      { wch: 18 }  // คงเหลือสะสม
    ]

    const filename = getExportFilenamePrefix('xlsx')
    XLSX.writeFile(wb, filename)

    toastSuccess(`Export Excel (${exportPeriodLabel.value}) สำเร็จ`)
    isExportModalOpen.value = false
  } catch (error: any) {
    console.error('Export Excel error:', error)
    toastError('เกิดข้อผิดพลาดในการ Export Excel')
  } finally {
    isExporting.value = false
  }
}

const exportToPDF = async () => {
  const { toastSuccess, toastError } = useAlert()
  if (exportTransactions.value.length === 0) {
    toastError('ไม่มีข้อมูลให้ Export ในช่วงเวลาที่เลือก')
    return
  }

  isExporting.value = true
  try {
    const filename = getExportFilenamePrefix('pdf')
    await generateCashflowPDF({
      periodLabel: exportPeriodLabel.value,
      transactions: exportTransactions.value,
      openingBalance: exportOpeningBalance.value,
      formatDate,
      filename,
      documentTitle: 'รายงานสรุปรายรับ - รายจ่าย'
    })

    toastSuccess(`Export PDF (${exportPeriodLabel.value}) สำเร็จ`)
    isExportModalOpen.value = false
  } catch (error: any) {
    console.error('Export PDF error:', error)
    toastError(error?.message || 'เกิดข้อผิดพลาดในการ Export PDF')
  } finally {
    isExporting.value = false
  }
}
</script>

<style scoped>
/* =====================================================================
   CASHFLOW — monthly ledger + spending calendar (Quiet Ledger tokens)
   desktop  >= 1024  overview: calendar & day | due soon & categories
   tablet   768-1023 overview: calendar full width, side cards in 2 cols
   mobile   < 768    single column, compact calendar (heat + dots only)
   ===================================================================== */
.cf {
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: 20px 24px 32px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: var(--text-primary);
}

.cf *,
.cf *::before,
.cf *::after { box-sizing: border-box; }

.cf svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.cf h1, .cf h2, .cf h3, .cf p { margin: 0; }
.cf ul { margin: 0; padding: 0; list-style: none; }

.tone-in { color: var(--ink-emerald); }
.tone-out { color: var(--ink-rose); }
.tone-soon { color: var(--ink-amber); }
.tone-late { color: var(--ink-rose); }
.tone-normal { color: var(--text-secondary); }

/* --- shared controls --- */
.cf-icon-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-secondary);
  cursor: pointer;
  transition: background-color .15s, color .15s, border-color .15s;
}
.cf-icon-btn:hover:not(:disabled) { background: var(--bg-hover); color: var(--text-primary); }
.cf-icon-btn:disabled { opacity: .5; cursor: not-allowed; }

.cf-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 12px;
  background: var(--brand);
  color: var(--brand-on);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .15s;
}
.cf-primary:hover { background: var(--brand-strong); }

.cf-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.cf-ghost:hover { background: var(--bg-hover); }
.cf-ghost svg { width: 15px; height: 15px; }

.cf-link-btn {
  min-height: 44px;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: var(--brand-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.cf-link-btn:hover { text-decoration: underline; }

.cf-seg {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 12px;
  background: var(--bg-elevated);
}
.cf-seg button {
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.cf-seg button.on { background: var(--bg-card); color: var(--text-primary); box-shadow: var(--shadow-sm); }

.cf-muted { color: var(--text-secondary); font-size: 13px; }
.cf-pad { padding: 4px 18px 18px; }

.cf-card {
  min-width: 0;
  padding: 18px;
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}
.cf-card--flush { padding: 0; overflow: hidden; }

.cf-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 12px 14px 8px 18px;
}
.cf-card-head--inset { padding: 0 0 12px; }
.cf-card-head h2 { font-size: 15px; font-weight: 700; }

.cf-alert {
  padding: 12px 16px;
  border: 1px solid color-mix(in srgb, var(--ink-rose) 32%, transparent);
  border-radius: 12px;
  background: color-mix(in srgb, var(--ink-rose) 10%, transparent);
  color: var(--ink-rose);
  font-size: 13px;
  font-weight: 600;
}

/* --- header --- */
.cf-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.cf-head-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  min-width: 0;
}
.cf-head h1 { font-size: 24px; font-weight: 800; letter-spacing: -.02em; }
.cf-month { display: flex; align-items: center; gap: 6px; }
.cf-month-label { min-width: 120px; text-align: center; font-size: 15px; font-weight: 700; }

.cf-head-actions { display: flex; align-items: center; gap: 8px; }

.cf-book {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}
.cf-book select {
  appearance: none;
  -webkit-appearance: none;
  height: 44px;
  max-width: 220px;
  padding: 0 34px 0 30px;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  cursor: pointer;
}
.cf-book select:focus-visible { outline: 3px solid var(--brand-ring); outline-offset: 2px; }
.cf-dot,
.cf-book-tag i {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.cf-book .cf-dot { position: absolute; left: 13px; pointer-events: none; }
.cf-book-chev { position: absolute; right: 11px; width: 16px !important; height: 16px !important; color: var(--text-muted); pointer-events: none; }

.cf-more { position: relative; }
.cf-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 30;
  min-width: 240px;
  padding: 6px;
  border: 1px solid var(--border-default);
  border-radius: 14px;
  background: var(--bg-card);
  box-shadow: var(--shadow-lg);
}
.cf-menu button {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.cf-menu button:hover:not(:disabled) { background: var(--bg-hover); }
.cf-menu button:disabled { color: var(--text-muted); cursor: not-allowed; }

/* --- summary --- */
.cf-summary {
  padding: 18px 20px;
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}
.cf-summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.cf-summary-head h2 { margin: 0; color: var(--text-secondary); font-size: 13px; font-weight: 600; }
.cf-seg--sm button { min-height: 30px; padding: 0 12px; font-size: 12px; }
.cf-summary-figs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.cf-summary-figs span { display: block; color: var(--text-secondary); font-size: 12px; font-weight: 600; }
.cf-summary-figs b {
  display: block;
  font-size: clamp(16px, 2.6vw, 26px);
  font-weight: 700;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.cf-meter {
  height: 8px;
  margin-top: 14px;
  border-radius: 99px;
  background: var(--bg-elevated-2);
  overflow: hidden;
}
.cf-meter i { display: block; height: 100%; border-radius: inherit; background: var(--brand); transition: width .4s ease; }
.cf-meter i.over { background: var(--ink-rose); }
.cf-summary-note {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 16px;
  margin-top: 8px !important;
  color: var(--text-secondary);
  font-size: 12px;
}
.cf-summary-note b { color: var(--text-primary); }

/* --- tabs --- */
.cf-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--border-subtle);
  overflow-x: auto;
  scrollbar-width: none;
}
.cf-tabs::-webkit-scrollbar { display: none; }
.cf-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.cf-tabs button:hover { color: var(--text-primary); }
.cf-tabs button.on { border-bottom-color: var(--brand); color: var(--brand-ink); font-weight: 700; }
.cf-tabs em {
  min-width: 20px;
  padding: 0 6px;
  border-radius: 99px;
  background: var(--bg-elevated-2);
  color: var(--text-secondary);
  font-size: 11px;
  font-style: normal;
  text-align: center;
}
.cf-tabs em.is-alert { background: color-mix(in srgb, var(--ink-amber) 18%, transparent); color: var(--ink-amber); }

/* --- overview layout --- */
.cf-overview {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr);
  gap: 16px;
  align-items: start;
}
.cf-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.cf-stack { display: flex; flex-direction: column; gap: 12px; width: min(860px, 100%); margin: 0 auto; }

/* --- calendar --- */
.cf-cal-week,
.cf-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}
.cf-cal-week { margin-bottom: 6px; }
.cf-cal-week span { color: var(--text-secondary); font-size: 12px; font-weight: 700; text-align: center; }

.cf-cal-cell {
  --heat: var(--bg-card);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 76px;
  padding: 6px 7px;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  background: var(--heat);
  color: var(--text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s, box-shadow .15s;
}
.cf-cal-cell:hover { border-color: var(--border-strong); }
.cf-cal-cell.future { color: var(--text-secondary); }
.cf-cal-cell.today .cf-cal-day {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 4px;
  border-radius: 99px;
  background: var(--brand);
  color: var(--brand-on);
}
.cf-cal-cell.selected { border-color: var(--brand); box-shadow: 0 0 0 1px var(--brand); }

.lv-1 { --heat: color-mix(in srgb, var(--ink-rose) 8%, var(--bg-card)); }
.lv-2 { --heat: color-mix(in srgb, var(--ink-rose) 18%, var(--bg-card)); }
.lv-3 { --heat: color-mix(in srgb, var(--ink-rose) 30%, var(--bg-card)); }
.lv-4 { --heat: color-mix(in srgb, var(--ink-rose) 44%, var(--bg-card)); }

.cf-cal-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.cf-cal-day { font-size: 13px; font-weight: 700; line-height: 22px; }
.cf-due-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--ink-amber); flex-shrink: 0; }
.cf-cal-figs { display: flex; flex-direction: column; align-items: flex-end; min-width: 0; }
.cf-cal-figs span { max-width: 100%; overflow: hidden; font-size: 11px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }

.cf-cal-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  margin-top: 12px;
  color: var(--text-secondary);
  font-size: 12px;
}
.cf-legend-scale,
.cf-legend-due { display: inline-flex; align-items: center; gap: 4px; }
.cf-legend-scale i { width: 14px; height: 14px; border-radius: 4px; background: var(--heat); border: 1px solid var(--border-subtle); }
.cf-legend-due { gap: 6px; }

/* --- rows (day detail, ledger, bills) --- */
.cf-day-head,
.cf-lg-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 14px 14px 14px 18px;
  border-bottom: 1px solid var(--border-subtle);
}
.cf-lg-head { padding: 10px 18px; background: var(--bg-elevated); }
.cf-day-title h2 { font-size: 15px; font-weight: 700; }
.cf-day-title p,
.cf-lg-head > span { color: var(--text-secondary); font-size: 12px; }
.cf-lg-head h3 { font-size: 13px; font-weight: 700; }
.cf-day-title b,
.cf-lg-head b { font-weight: 700; }

.cf-rows > li + li { border-top: 1px solid var(--border-subtle); }
.cf-rows + .cf-rows { border-top: 1px solid var(--border-subtle); }

.cf-row,
.cf-bill-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 10px 18px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cf-row:hover,
.cf-bill-main:hover { background: var(--bg-hover); }
.cf-row:disabled { opacity: .5; cursor: progress; }

.cf-row-text { display: flex; flex-direction: column; min-width: 0; }
.cf-row-text strong { overflow: hidden; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.cf-row-text small { overflow: hidden; color: var(--text-secondary); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.cf-row-amt { font-size: 14px; font-weight: 700; white-space: nowrap; }

.cf-book-tag { display: inline-flex; align-items: center; gap: 4px; margin-right: 6px; color: var(--text-secondary); font-weight: 600; }

.cf-tx { display: flex; align-items: center; }
.cf-tx .cf-row { flex: 1; min-width: 0; }
.cf-del { margin-right: 10px; border-color: transparent; background: transparent; color: var(--text-muted); }
.cf-del:hover:not(:disabled) { color: var(--ink-rose); }
.cf-del svg { width: 17px; height: 17px; }

.cf-bill { display: flex; align-items: center; }
.cf-bill-main { flex: 1; min-width: 0; grid-template-columns: 58px minmax(0, 1fr) auto; }
.cf-bill-date { font-size: 13px; font-weight: 700; }
.cf-pay {
  min-height: 40px;
  margin-right: 14px;
  padding: 0 12px;
  border: 1px solid var(--border-default);
  border-radius: 10px;
  background: var(--bg-card);
  color: var(--text-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.cf-pay:hover:not(:disabled) { border-color: var(--ink-emerald); color: var(--ink-emerald); }
.cf-pay:disabled { opacity: .6; cursor: progress; }

/* --- categories --- */
.cf-cats { display: flex; flex-direction: column; gap: 10px; }
.cf-cats li {
  display: grid;
  grid-template-columns: minmax(72px, 110px) minmax(0, 1fr) auto 40px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}
.cf-cat-name { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.cf-cat-bar { height: 8px; border-radius: 99px; background: var(--bg-elevated); overflow: hidden; }
.cf-cat-bar i { display: block; height: 100%; border-radius: inherit; }
.cf-cats.is-out .cf-cat-bar i { background: color-mix(in srgb, var(--ink-rose) 75%, var(--bg-card)); }
.cf-cats.is-in .cf-cat-bar i { background: color-mix(in srgb, var(--ink-emerald) 75%, var(--bg-card)); }
.cf-cats b { font-weight: 700; text-align: right; }
.cf-cats em { color: var(--text-secondary); font-size: 12px; font-style: normal; text-align: right; }

/* --- ledger / recurring --- */
.cf-ledger-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}
.cf-ledger-tools b { color: var(--text-primary); }

.cf-rec-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 32px;
}
.cf-rec-head > div span { display: block; color: var(--text-secondary); font-size: 12px; font-weight: 600; }
.cf-rec-head > div b { font-size: 20px; font-weight: 700; }
.cf-rec-head .cf-primary { margin-left: auto; }

.cf-empty {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 40px 20px;
  border: 1px dashed var(--border-default);
  border-radius: 16px;
  color: var(--text-secondary);
  font-size: 13px;
  text-align: center;
}
.cf-empty strong { color: var(--text-primary); font-size: 15px; }
.cf-empty .cf-primary { margin-top: 8px; }

.cf-skel { display: flex; flex-direction: column; gap: 12px; }
.cf-skel i { height: 120px; border-radius: 16px; background: var(--bg-elevated); animation: cf-pulse 1.1s ease-in-out infinite alternate; }
@keyframes cf-pulse { to { opacity: .5; } }

/* =====================================================================
   TABLET 768 – 1023
   ===================================================================== */
@media (max-width: 1023px) {
  .cf { padding: 16px 20px 28px; }
  .cf-overview { grid-template-columns: minmax(0, 1fr); }
  .cf-col--side { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
  .cf-cal-cell { min-height: 68px; }
}

/* =====================================================================
   MOBILE < 768
   ===================================================================== */
@media (max-width: 767px) {
  .cf { padding: 12px 12px 16px; gap: 12px; }
  .cf-head { gap: 10px; }
  .cf-head-main { width: 100%; justify-content: space-between; }
  .cf-head h1 { font-size: 22px; }
  .cf-month-label { min-width: 0; font-size: 14px; }
  .cf-head-actions { width: 100%; }
  .cf-book { flex: 1; }
  .cf-book select { width: 100%; max-width: none; font-size: 16px; }
  .cf-primary span { display: none; }
  .cf-head-actions .cf-primary { width: 44px; padding: 0; }
  .cf-rec-head .cf-primary span,
  .cf-empty .cf-primary span { display: inline; }
  .cf-rec-head .cf-primary { width: 100%; margin-left: 0; }

  .cf-summary { padding: 14px; }
  .cf-summary-figs { gap: 8px; }
  .cf-summary-figs span { font-size: 11px; }

  .cf-tabs button { flex: 1; justify-content: center; padding: 0 8px; }

  .cf-col--side { display: flex; }
  .cf-card { padding: 14px; }
  .cf-card--flush { padding: 0; }

  .cf-cal-week,
  .cf-cal-grid { gap: 4px; }
  .cf-cal-cell {
    min-height: 0;
    aspect-ratio: 1;
    padding: 4px;
    align-items: center;
    justify-content: center;
    gap: 2px;
  }
  .cf-cal-top { flex-direction: column; gap: 2px; }
  .cf-cal-figs { display: none; }

  .cf-row, .cf-bill-main { padding: 10px 14px; }
  .cf-bill-main { grid-template-columns: 52px minmax(0, 1fr) auto; gap: 10px; }
  .cf-pay { margin-right: 10px; }
  .cf-day-head, .cf-lg-head { padding-left: 14px; }
  .cf-cats li { grid-template-columns: minmax(64px, 96px) minmax(0, 1fr) auto; }
  .cf-cats em { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .cf-meter i { transition: none; }
  .cf-skel i { animation: none; }
}

/* ───── modals (teleported → :global) ───── */
:global(.cxm-overlay) { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(3, 5, 12, .62); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
:global(.cxm-overlay--top) { z-index: 70; }
:global(.cxm) { --ac: var(--brand); position: relative; width: 100%; max-width: 480px; max-height: min(88vh, 760px); display: flex; flex-direction: column; overflow: hidden; border-radius: 28px; border: 1px solid var(--border-default); background: var(--bg-card); color: var(--text-primary); box-shadow: 0 40px 100px -20px rgba(0, 0, 0, .55); }
:global(.cxm--in) { --ac: var(--ink-emerald); }
:global(.cxm--out) { --ac: var(--ink-rose); }
:global(.cxm--amber) { --ac: var(--ink-amber); }
:global(.cxm-head) { position: relative; display: flex; align-items: center; gap: 14px; padding: 20px 22px 18px; background: linear-gradient(160deg, color-mix(in srgb, var(--ac) 20%, transparent), transparent 75%); }
:global(.cxm-badge) { width: 46px; height: 46px; flex-shrink: 0; display: grid; place-items: center; border-radius: 16px; font-size: 22px; background: color-mix(in srgb, var(--ac) 22%, var(--bg-card)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ac) 40%, transparent); }
:global(.cxm-head-txt) { flex: 1; min-width: 0; }
:global(.cxm-head-txt h3) { margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -.01em; }
:global(.cxm-head-txt p) { margin: 2px 0 0; font-size: 12px; color: var(--text-muted); }
:global(.cxm-x) { width: 34px; height: 34px; flex-shrink: 0; border-radius: 50%; border: 0; background: var(--bg-elevated); color: var(--text-secondary); font-size: 13px; cursor: pointer; }
:global(.cxm-x:hover) { color: var(--text-primary); background: var(--bg-surface, var(--bg-elevated)); }
:global(.cxm-form) { display: flex; flex-direction: column; min-height: 0; flex: 1; }
:global(.cxm-body) { display: flex; flex-direction: column; gap: 16px; padding: 4px 22px 20px; overflow-y: auto; flex: 1; min-height: 0; }
:global(.cxm-body--flush) { padding: 0 0 6px; gap: 0; }
:global(.cxm-foot) { display: flex; align-items: center; gap: 10px; padding: 14px 22px; border-top: 1px solid var(--border-subtle); background: var(--bg-elevated); }
:global(.cxm-foot--between) { justify-content: space-between; font-size: 13px; color: var(--text-secondary); }
:global(.cxm-foot--between b) { font-size: 16px; font-weight: 800; color: var(--ac); }
:global(.cxm-grow) { flex: 1; }
:global(.cxm-btn) { height: 42px; padding: 0 20px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-radius: 999px; border: 1px solid var(--border-default); background: var(--bg-card); color: var(--text-secondary); font-size: 13px; font-weight: 700; font-family: inherit; cursor: pointer; transition: transform .15s, background .15s; }
:global(.cxm-btn:hover) { color: var(--text-primary); }
:global(.cxm-btn--main) { border: 0; color: #fff; background: linear-gradient(135deg, var(--ac), color-mix(in srgb, var(--ac) 60%, var(--brand-2))); box-shadow: 0 8px 20px -8px var(--ac); }
:global(.cxm-btn--main:hover) { color: #fff; }
:global(.cxm-form .cxm-foot .cxm-btn--main) { flex: 1; }
:global(.cxm-btn--danger) { border-color: color-mix(in srgb, var(--ink-rose) 40%, transparent); background: color-mix(in srgb, var(--ink-rose) 12%, transparent); color: var(--ink-rose); }
:global(.cxm-btn--danger:hover) { color: var(--ink-rose); }
:global(.cxm-btn--sm) { height: 32px; padding: 0 14px; font-size: 12px; }
:global(.cxm-btn:disabled) { opacity: .5; cursor: not-allowed; }
:global(.cxm-spin) { display: inline-block; width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff; animation: cx-rot .8s linear infinite; }

:global(.cxm-row) { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
:global(.cxm-f) { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
:global(.cxm-f > label) { font-size: 12px; font-weight: 700; color: var(--text-secondary); }
:global(.cxm-f label i), :global(.cxm-money label i) { font-style: normal; color: var(--ink-rose); }
:global(.cxm-f label small), :global(.cxm-money label small) { font-weight: 500; font-size: 10px; color: var(--text-muted); margin-left: 4px; }
:global(.cxm-in) { width: 100%; padding: 11px 14px; border-radius: 14px; border: 1px solid var(--border-default); background: var(--bg-elevated); color: var(--text-primary); font-size: 14px; font-family: inherit; outline: none; transition: border-color .15s, box-shadow .15s; }
:global(.cxm-in:focus) { border-color: var(--ac); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ac) 22%, transparent); }
:global(textarea.cxm-in) { resize: none; }

:global(.cxm-seg) { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 16px; background: var(--bg-elevated); }
:global(.cxm-seg--3) { grid-template-columns: repeat(3, 1fr); }
:global(.cxm-seg button) { height: 40px; border-radius: 12px; border: 0; background: transparent; color: var(--text-muted); font-size: 13px; font-weight: 700; font-family: inherit; cursor: pointer; transition: background .15s, color .15s; }
:global(.cxm-seg button.on) { background: var(--bg-card); color: var(--text-primary); box-shadow: 0 2px 8px rgba(0, 0, 0, .18); }
:global(.cxm-seg button.seg-in.on) { background: var(--ink-emerald); color: #fff; }
:global(.cxm-seg button.seg-out.on) { background: var(--ink-rose); color: #fff; }
:global(.cxm-seg--3 button.on) { background: var(--brand); color: #fff; }

:global(.cxm-money) { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 20px; background: color-mix(in srgb, var(--ac) 9%, var(--bg-elevated)); border: 1px solid color-mix(in srgb, var(--ac) 25%, transparent); }
:global(.cxm-money > label) { font-size: 12px; font-weight: 700; color: var(--text-secondary); }
:global(.cxm-money-box) { display: flex; align-items: center; gap: 8px; }
:global(.cxm-money-box span) { font-size: 28px; font-weight: 800; color: var(--ac); }
:global(.cxm-money-box input) { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 28px; font-weight: 800; font-family: inherit; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
:global(.cxm-money-box input::placeholder) { font-size: 18px; font-weight: 500; color: var(--text-muted); }
:global(.cxm-calc) { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--text-muted); }
:global(.cxm-calc b) { color: var(--ac); font-size: 14px; }
:global(.cxm-calc button) { height: 24px; padding: 0 10px; border-radius: 99px; border: 0; background: color-mix(in srgb, var(--ac) 22%, transparent); color: var(--ac); font-size: 11px; font-weight: 800; cursor: pointer; }

:global(.cxm-menu) { position: absolute; left: 0; right: 0; top: 100%; margin-top: 6px; z-index: 30; max-height: 200px; overflow-y: auto; padding: 6px; border-radius: 16px; border: 1px solid var(--border-default); background: var(--bg-card); box-shadow: 0 18px 40px -10px rgba(0, 0, 0, .45); }
:global(.cxm-menu button) { display: block; width: 100%; padding: 9px 12px; border: 0; border-radius: 10px; background: transparent; color: var(--text-secondary); font-size: 13px; text-align: left; font-family: inherit; cursor: pointer; }
:global(.cxm-menu button.hi), :global(.cxm-menu button:hover) { background: color-mix(in srgb, var(--ac) 18%, transparent); color: var(--text-primary); }
:global(.cxm-menu button.new) { color: var(--ac); }
:global(.cxm-menu p) { margin: 0; padding: 10px; font-size: 12px; text-align: center; color: var(--text-muted); }

:global(.cxm-switch) { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 16px; border-radius: 18px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); cursor: pointer; }
:global(.cxm-switch span) { display: flex; flex-direction: column; gap: 2px; }
:global(.cxm-switch strong) { font-size: 13px; }
:global(.cxm-switch small) { font-size: 11px; color: var(--text-muted); }
:global(.cxm-switch input) { position: absolute; opacity: 0; pointer-events: none; }
:global(.cxm-switch i) { position: relative; width: 44px; height: 26px; flex-shrink: 0; border-radius: 99px; background: var(--border-default); transition: background .2s; }
:global(.cxm-switch i::after) { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, .3); transition: transform .2s; }
:global(.cxm-switch input:checked + i) { background: var(--ac); }
:global(.cxm-switch input:checked + i::after) { transform: translateX(18px); }
:global(.cxm-switch input:focus-visible + i) { outline: 2px solid var(--ac); outline-offset: 2px; }

:global(.cxm-note) { margin: 0; padding: 12px 14px; border-radius: 16px; background: color-mix(in srgb, var(--ink-sky) 10%, transparent); color: var(--text-secondary); font-size: 12px; line-height: 1.6; }


:global(.cxm-sum) { padding: 14px 16px; border-radius: 18px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 12px; }
:global(.cxm-sum-top) { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13px; }
:global(.cxm-sum-top span) { padding: 2px 10px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-ink); font-size: 11px; font-weight: 800; flex-shrink: 0; }
:global(.cxm-sum-top span.empty) { background: color-mix(in srgb, var(--ink-rose) 15%, transparent); color: var(--ink-rose); }
:global(.cxm-sum-grid) { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; padding-top: 12px; border-top: 1px dashed var(--border-default); }
:global(.cxm-sum-grid small) { display: block; font-size: 10px; color: var(--text-muted); }
:global(.cxm-sum-grid b) { display: block; margin-top: 2px; font-size: 12px; font-weight: 800; overflow: hidden; text-overflow: ellipsis; }
:global(.cxm-sum .in) { color: var(--ink-emerald); }
:global(.cxm-sum .out) { color: var(--ink-rose); }

:global(.cxm-files) { display: flex; flex-direction: column; gap: 8px; }
:global(.cxm-files button) { --fc: var(--brand); display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; border-radius: 18px; border: 1px solid var(--border-default); background: var(--bg-card); color: var(--text-primary); text-align: left; font-family: inherit; cursor: pointer; transition: border-color .15s, transform .15s; }
:global(.cxm-files button:not(:disabled):hover) { border-color: var(--fc); transform: translateY(-1px); }
:global(.cxm-files button:disabled) { opacity: .5; cursor: not-allowed; }
:global(.cxm-files .file-pdf) { --fc: var(--ink-rose); }
:global(.cxm-files .file-xls) { --fc: var(--ink-emerald); }
:global(.cxm-files .file-csv) { --fc: var(--ink-sky); }
:global(.cxm-files button > span) { width: 42px; height: 42px; flex-shrink: 0; display: grid; place-items: center; border-radius: 14px; background: color-mix(in srgb, var(--fc) 16%, transparent); color: var(--fc); font-size: 11px; font-weight: 800; }
:global(.cxm-files button > div) { flex: 1; min-width: 0; display: flex; flex-direction: column; }
:global(.cxm-files strong) { font-size: 13px; }
:global(.cxm-files small) { font-size: 11px; color: var(--text-muted); }
:global(.cxm-files em) { display: inline-flex; align-items: center; gap: 6px; font-style: normal; padding: 6px 14px; border-radius: 99px; background: var(--fc); color: #fff; font-size: 12px; font-weight: 800; flex-shrink: 0; }

:global(.cxm-bar) { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 12px; color: var(--text-muted); font-weight: 600; }
:global(.cxm-books) { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; max-height: 320px; overflow-y: auto; }
:global(.cxm-books li) { --bk: var(--brand); display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 18px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); }
:global(.cxm-books li > div:nth-child(2)) { flex: 1; min-width: 0; display: flex; flex-direction: column; }
:global(.cxm-books strong) { display: flex; align-items: center; gap: 8px; font-size: 14px; }
:global(.cxm-books em) { font-style: normal; padding: 1px 8px; border-radius: 99px; background: var(--brand-soft); color: var(--brand-ink); font-size: 10px; font-weight: 800; }
:global(.cxm-books small) { font-size: 11px; color: var(--text-muted); }
:global(.cxm-book-ico) { width: 42px; height: 42px; flex-shrink: 0; display: grid; place-items: center; border-radius: 14px; font-size: 20px; background: color-mix(in srgb, var(--bk) 22%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bk) 45%, transparent); }
:global(.cxm-book-tools) { display: flex; gap: 6px; flex-shrink: 0; }

:global(.cxm-icons) { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
:global(.cxm-icons button) { aspect-ratio: 1; display: grid; place-items: center; border-radius: 12px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); font-size: 18px; cursor: pointer; transition: transform .15s; }
:global(.cxm-icons button.on) { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 22%, transparent); transform: scale(1.08); }
:global(.cxm-colors) { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
:global(.cxm-colors button) { height: 34px; border-radius: 12px; border: 2px solid transparent; color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; transition: transform .15s; }
:global(.cxm-colors button.on) { border-color: #fff; transform: scale(1.06); box-shadow: 0 6px 16px -4px currentColor; }

@media (max-width: 640px) {
  :global(.cxm-overlay) { align-items: flex-end; padding: 0; }
  :global(.cxm) { max-width: none; max-height: 92vh; border-radius: 28px 28px 0 0; }
  :global(.cxm-row) { grid-template-columns: 1fr; }
  :global(.cxm-foot) { padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
}
</style>
