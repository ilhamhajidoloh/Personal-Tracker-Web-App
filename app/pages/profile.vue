<template>
  <AppTabsLayout>
    <div class="pf-page">
      <!-- Hidden avatar input -->
      <input
        ref="avatarFileInput"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        class="hidden"
        @change="handleAvatarFileChange"
      />

      <!-- Identity -->
      <div class="pf-me">
        <button
          type="button"
          class="pf-avatar"
          :disabled="isUploadingAvatar || isDeletingAvatar"
          :aria-label="profileImageUrl ? 'เปลี่ยนรูปโปรไฟล์' : 'อัปโหลดรูปโปรไฟล์'"
          @click="triggerSelectAvatar"
        >
          <img
            v-if="profileImageUrl"
            :src="profileImageUrl"
            :alt="displayName"
            @error="userMe ? userMe.profileImageUrl = null : null"
          />
          <span v-else>{{ avatarFallback }}</span>
          <span v-if="isUploadingAvatar || isDeletingAvatar" class="pf-avatar-busy">
            <span class="pf-spin"></span>
          </span>
          <span v-else class="pf-avatar-cam" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          </span>
        </button>
        <button type="button" class="pf-me-text" @click="openEditProfileModal">
          <h1>{{ displayName }}</h1>
          <p>{{ currentUser?.email || '-' }}</p>
        </button>
        <svg class="pf-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </div>

      <div v-if="errorMessage" class="pf-error" role="alert">{{ errorMessage }}</div>

      <div v-if="isLoading" class="pf-loading">
        <span class="pf-spin"></span>
        <span>กำลังโหลดข้อมูลโปรไฟล์...</span>
      </div>

      <div v-else class="pf-grid">
        <!-- LEFT -->
        <div class="pf-col">
          <!-- Modules -->
          <section>
            <div class="pf-sec-h">
              <h2>ฟังก์ชันที่ใช้</h2>
              <span class="pf-meta">{{ enabledModules.length }} / {{ allModules.length }}</span>
            </div>
            <div class="pf-list">
              <div
                v-for="mod in allModules"
                :key="mod.id"
                class="pf-row"
                :class="{ 'pf-dim': !isModuleEnabled(mod.id) }"
              >
                <svg class="pf-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="moduleIconPath(mod.id)"></svg>
                <span class="pf-t">
                  {{ mod.shortLabel }}
                  <small>{{ mod.description }}</small>
                </span>
                <button
                  type="button"
                  role="switch"
                  class="pf-sw"
                  :aria-checked="isModuleEnabled(mod.id)"
                  :aria-label="mod.shortLabel"
                  @click="handleToggleModule(mod.id, mod.shortLabel)"
                ></button>
              </div>
            </div>
            <div class="pf-foot">
              <button type="button" class="pf-link" @click="handleEnableAllModules">เปิดทั้งหมด</button>
              <button type="button" class="pf-link" @click="handleEnableOnlyCashflow">เฉพาะการเงิน</button>
            </div>
          </section>

          <!-- Account -->
          <section>
            <div class="pf-sec-h"><h2>บัญชี</h2></div>
            <div class="pf-list">
              <button type="button" class="pf-row pf-row-btn" @click="openChangePasswordModal">
                <svg class="pf-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                <span class="pf-t">รหัสผ่าน</span>
                <span class="pf-v">{{ userHasPassword ? 'ตั้งค่าแล้ว' : 'ยังไม่ได้ตั้ง' }}</span>
                <svg class="pf-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
              </button>
              <button
                v-if="profileImageUrl"
                type="button"
                class="pf-row pf-row-btn pf-danger"
                :disabled="isUploadingAvatar || isDeletingAvatar"
                @click="handleDeleteAvatar"
              >
                <svg class="pf-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
                <span class="pf-t">ลบรูปโปรไฟล์</span>
              </button>
            </div>
          </section>
        </div>

        <!-- RIGHT -->
        <div class="pf-col">
          <!-- Notifications matrix -->
          <section>
            <div class="pf-sec-h"><h2>การแจ้งเตือน</h2></div>
            <div class="pf-list">
              <div v-if="isEmailLoading || isLineLoading" class="pf-loading pf-loading-sm">
                <span class="pf-spin"></span><span>กำลังตรวจสอบ...</span>
              </div>
              <template v-else>
                <div class="pf-matrix" role="group" aria-label="ตารางการแจ้งเตือน">
                  <div class="pf-hd pf-hd-first"></div>
                  <div class="pf-hd">LINE</div>
                  <div class="pf-hd">อีเมล</div>

                  <template v-for="row in notifyRows" :key="row.key">
                    <div class="pf-lbl">{{ row.label }}<small>{{ row.hint }}</small></div>

                    <div class="pf-cell">
                      <button
                        v-if="row.line"
                        type="button"
                        role="checkbox"
                        class="pf-chk"
                        :aria-checked="row.line.get()"
                        :aria-label="`${row.label} ทาง LINE`"
                        :disabled="!lineStatus.connected"
                        :title="lineStatus.connected ? '' : 'เชื่อมต่อ LINE ก่อน'"
                        @click="row.line.set(!row.line.get())"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4 10-10"/></svg>
                      </button>
                      <span v-else class="pf-na" title="ช่องทางนี้ยังไม่รองรับ">–</span>
                    </div>

                    <div class="pf-cell">
                      <button
                        type="button"
                        role="checkbox"
                        class="pf-chk"
                        :aria-checked="row.email.get()"
                        :aria-label="`${row.label} ทางอีเมล`"
                        :disabled="!isEmailConfigured"
                        :title="isEmailConfigured ? '' : 'ยังไม่ได้ตั้งค่า SMTP ของเซิร์ฟเวอร์'"
                        @click="row.email.set(!row.email.get())"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4 10-10"/></svg>
                      </button>
                    </div>
                  </template>
                </div>

                <p class="pf-note">LINE แจ้งงานและกิจกรรมเป็นชุดเดียวกัน (เมื่อมีการเพิ่มหรือแก้ไข) ส่วนอีเมลแจ้งเตือนก่อนถึงกำหนด</p>

                <div class="pf-opts">
                  <div class="pf-row pf-row-flush">
                    <span class="pf-t">ส่งอีเมลแจ้งเตือน</span>
                    <button
                      type="button"
                      role="switch"
                      class="pf-sw"
                      :aria-checked="emailPrefs.enabled"
                      aria-label="เปิดการแจ้งเตือนทางอีเมล"
                      :disabled="!isEmailConfigured"
                      @click="emailPrefs.enabled = !emailPrefs.enabled"
                    ></button>
                  </div>
                  <div class="pf-row pf-row-flush">
                    <span class="pf-t">เตือนก่อนคาบเรียน</span>
                    <select v-model.number="classReminderMinutes" class="pf-input" aria-label="เตือนก่อนคาบเรียน">
                      <option :value="5">5 นาที</option>
                      <option :value="10">10 นาที</option>
                      <option :value="15">15 นาที</option>
                      <option :value="30">30 นาที</option>
                      <option :value="60">1 ชั่วโมง</option>
                    </select>
                  </div>
                  <div class="pf-row pf-row-flush">
                    <span class="pf-t">ส่งอีเมลไปที่</span>
                    <input
                      v-model="emailPrefs.recipientEmail"
                      type="email"
                      class="pf-input pf-input-email"
                      :placeholder="currentUser?.email || 'your_email@gmail.com'"
                      aria-label="อีเมลปลายทาง"
                    >
                  </div>
                </div>

                <div class="pf-actions">
                  <button type="button" class="pf-btn" :disabled="isTestingEmail || isTestingLine" @click="handleSendNotificationTest">
                    {{ (isTestingEmail || isTestingLine) ? 'กำลังส่ง...' : 'ส่งข้อความทดสอบ' }}
                  </button>
                  <button type="button" class="pf-btn pf-btn-pri" :disabled="isSavingEmail || isSavingLine" @click="handleSaveNotifications">
                    {{ (isSavingEmail || isSavingLine) ? 'กำลังบันทึก...' : 'บันทึก' }}
                  </button>
                </div>
              </template>
            </div>
          </section>

          <!-- Connections -->
          <section>
            <div class="pf-sec-h"><h2>การเชื่อมต่อ</h2></div>
            <div class="pf-list">
              <!-- LINE -->
              <button
                type="button"
                class="pf-row pf-row-btn"
                :aria-expanded="openPanel === 'line'"
                @click="togglePanel('line')"
              >
                <span class="pf-dot" :class="lineStatus.connected ? 'pf-dot-on' : 'pf-dot-off'"></span>
                <span class="pf-t">LINE<small>{{ lineStatus.connected ? lineStatusLabel : 'รับแจ้งเตือนผ่าน LINE' }}</small></span>
                <span class="pf-st">{{ isLineLoading ? 'กำลังตรวจสอบ...' : (lineStatus.connected ? 'เชื่อมต่อแล้ว' : 'ยังไม่เชื่อมต่อ') }}</span>
                <svg class="pf-chev" :class="{ 'pf-chev-open': openPanel === 'line' }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
              </button>
              <div v-if="openPanel === 'line'" class="pf-panel">
                <template v-if="lineStatus.connected">
                  <div class="pf-kv"><span>LINE User ID</span><code>{{ lineStatus.lineUserId.substring(0, 8) }}…</code></div>
                  <div class="pf-panel-actions">
                    <button type="button" class="pf-btn" :disabled="isLineLoading" @click="refreshLineStatus">รีเฟรชสถานะ</button>
                    <button type="button" class="pf-btn pf-btn-danger" :disabled="isSavingLine" @click="disconnectLine">ตัดการเชื่อมต่อ</button>
                  </div>
                </template>
                <template v-else>
                  <ol class="pf-steps">
                    <li>กด "สร้างโค้ด"</li>
                    <li>ส่งข้อความนั้นไปหา {{ lineBotDisplayName }}</li>
                    <li>ระบบจะผูกบัญชีให้อัตโนมัติ</li>
                  </ol>
                  <div v-if="lineLinkCode" class="pf-code">
                    <textarea :value="lineLinkCode.code" rows="2" readonly aria-label="โค้ดเชื่อมต่อ LINE"></textarea>
                    <div class="pf-code-foot">
                      <span>หมดอายุ {{ lineLinkCodeExpiresAtText }}</span>
                      <button type="button" class="pf-link" @click="copyLineLinkCode">คัดลอก</button>
                    </div>
                  </div>
                  <div class="pf-panel-actions">
                    <a v-if="lineBotAddFriendUrl" :href="lineBotAddFriendUrl" target="_blank" rel="noopener noreferrer" class="pf-btn">เพิ่มเพื่อน</a>
                    <button type="button" class="pf-btn" :disabled="isGeneratingLineCode" @click="generateLineLinkCode()">
                      {{ isGeneratingLineCode ? 'กำลังสร้าง...' : (hasLineLinkCode ? 'สร้างโค้ดใหม่' : 'สร้างโค้ด') }}
                    </button>
                    <button type="button" class="pf-btn pf-btn-pri" @click="openLineForConnection">เปิด LINE</button>
                  </div>
                </template>
              </div>

              <!-- Google Calendar -->
              <button
                type="button"
                class="pf-row pf-row-btn"
                :aria-expanded="openPanel === 'google'"
                @click="togglePanel('google')"
              >
                <span class="pf-dot" :class="googleStatus.connected ? 'pf-dot-on' : 'pf-dot-off'"></span>
                <span class="pf-t">Google Calendar<small>ซิงค์กิจกรรมอัตโนมัติ</small></span>
                <span class="pf-st">{{ isGoogleLoading ? 'กำลังตรวจสอบ...' : googleStatusLabel }}</span>
                <svg class="pf-chev" :class="{ 'pf-chev-open': openPanel === 'google' }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
              </button>
              <div v-if="openPanel === 'google'" class="pf-panel">
                <template v-if="googleStatus.connected">
                  <p class="pf-panel-text">กิจกรรมใหม่จะถูกซิงค์ไปยัง Google Calendar อัตโนมัติ</p>
                  <div class="pf-panel-actions">
                    <button type="button" class="pf-btn" :disabled="isGoogleLoading" @click="refreshGoogleStatus">รีเฟรชสถานะ</button>
                    <button type="button" class="pf-btn" :disabled="isSyncingAllGoogle" @click="syncAllEvents">
                      {{ isSyncingAllGoogle ? 'กำลังซิงค์...' : 'ซิงค์ย้อนหลัง' }}
                    </button>
                    <button type="button" class="pf-btn pf-btn-danger" :disabled="isDisconnectingGoogle" @click="disconnectGoogle">ตัดการเชื่อมต่อ</button>
                  </div>
                </template>
                <template v-else>
                  <p class="pf-panel-text">เชื่อมต่อเพื่อซิงค์กิจกรรมไปยัง Google Calendar</p>
                  <div class="pf-panel-actions">
                    <a href="/api/google/auth" class="pf-btn pf-btn-pri">เชื่อมต่อ Google</a>
                  </div>
                </template>
              </div>

              <!-- Email (read-only status) -->
              <div class="pf-row">
                <span class="pf-dot" :class="isEmailConfigured ? 'pf-dot-on' : 'pf-dot-off'"></span>
                <span class="pf-t">อีเมล (Gmail)<small>{{ emailStatus.smtpUserMasked || 'ยังไม่ได้ตั้งค่า' }}</small></span>
                <span class="pf-st">{{ emailStatusLabel }}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>

    <!-- Edit Profile Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div
          v-if="isEditProfileModalOpen"
          class="fixed inset-0 z-[90] flex items-center justify-center p-4"
          style="background: rgba(3,5,12,0.62); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);"
          @click.self="closeEditProfileModal"
        >
          <Transition name="modal">
            <div v-if="isEditProfileModalOpen" class="relative z-10 w-full max-w-md bg-gray-900 border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden">
              <div class="flex items-center justify-between px-6 py-4 border-b border-gray-800/80">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl bg-violet-500/20 flex items-center justify-center text-base">👤</div>
                  <div>
                    <h2 class="text-base font-semibold text-white">แก้ไขข้อมูลโปรไฟล์</h2>
                    <p class="text-xs text-gray-500">ปรับเปลี่ยนข้อมูลส่วนตัวของคุณ</p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="closeEditProfileModal"
                  class="w-8 h-8 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center transition-all tap-scale touch-target"
                >✕</button>
              </div>

              <form class="p-6 space-y-4" @submit.prevent="submitEditProfile">
                <div>
                  <label class="block text-xs font-medium text-gray-400 mb-1.5">อีเมลบัญชี</label>
                  <input
                    :value="currentUser?.email || ''"
                    type="email"
                    disabled
                    class="w-full bg-gray-800/40 border border-gray-700/40 rounded-xl px-4 py-2.5 text-sm text-gray-400 outline-none cursor-not-allowed"
                  >
                  <p class="text-[11px] text-gray-600 mt-1">ไม่อนุญาตให้แก้ไขอีเมลที่ลงทะเบียนแล้ว</p>
                </div>
                <div>
                  <label class="block text-xs font-medium text-gray-400 mb-1.5">ชื่อ - นามสกุล (ชื่อที่แสดง) <span class="text-rose-400">*</span></label>
                  <input
                    v-model="editProfileForm.fullName"
                    type="text"
                    maxlength="100"
                    placeholder="กรอกชื่อ-นามสกุล เช่น สมชาย ใจดี"
                    class="w-full bg-gray-800/80 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20 transition-all"
                  >
                </div>

                <div class="flex gap-3 pt-2">
                  <button
                    type="button"
                    @click="closeEditProfileModal"
                    class="flex-1 py-2.5 rounded-xl bg-gray-800/80 hover:bg-gray-800 border border-gray-700/60 text-sm font-medium text-gray-300 hover:text-white transition-all tap-scale touch-target"
                  >ยกเลิก</button>
                  <button
                    type="submit"
                    :disabled="isSubmittingProfile"
                    class="flex-1 btn-primary py-2.5 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold flex items-center justify-center gap-2 tap-scale touch-target"
                  >
                    <span v-if="isSubmittingProfile" class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                    {{ isSubmittingProfile ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
                  </button>
                </div>
              </form>
            </div>
          </Transition>
          <div class="absolute inset-0 z-0 bg-black/70 backdrop-blur-sm" @click="closeEditProfileModal"></div>
        </div>
      </Transition>
    </Teleport>

    <!-- Change Password Modal -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div
          v-if="isChangePasswordModalOpen"
          class="fixed inset-0 z-[90] flex items-center justify-center p-4"
          style="background: rgba(3,5,12,0.62); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);"
          @click.self="closeChangePasswordModal"
        >
          <Transition name="modal">
            <div v-if="isChangePasswordModalOpen" class="relative z-10 w-full max-w-md bg-gray-900 border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden">
              <div class="flex items-center justify-between px-6 py-4 border-b border-gray-800/80">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center text-base">🔑</div>
                  <div>
                    <h2 class="text-base font-semibold text-white">{{ userHasPassword ? 'เปลี่ยนรหัสผ่าน' : 'ตั้งรหัสผ่านใหม่' }}</h2>
                    <p class="text-xs text-gray-500">
                      {{ userHasPassword ? 'กรอกรหัสผ่านปัจจุบันและรหัสผ่านใหม่' : 'ตั้งรหัสผ่านสำหรับเข้าใช้งานด้วยอีเมลครั้งแรก' }}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="closeChangePasswordModal"
                  class="w-8 h-8 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center transition-all tap-scale touch-target"
                >✕</button>
              </div>

              <form class="p-6 space-y-4" @submit.prevent="submitChangePassword">
                <!-- Current password (only if user already has password set) -->
                <div v-if="userHasPassword">
                  <label class="block text-xs font-medium text-gray-400 mb-1.5">รหัสผ่านปัจจุบัน <span class="text-rose-400">*</span></label>
                  <input
                    v-model="changePasswordForm.currentPassword"
                    type="password"
                    autocomplete="current-password"
                    placeholder="กรอกรหัสผ่านปัจจุบัน"
                    class="w-full bg-gray-800/80 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all"
                  >
                </div>
                <!-- Notice for first time password creation -->
                <div v-else class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 flex items-start gap-2">
                  <span class="text-base leading-none">💡</span>
                  <span>คุณเข้าสู่ระบบด้วย Social Email เป็นครั้งแรก กรุณากำหนดรหัสผ่านเพื่อสิทธิ์การเข้าใช้งานผ่านอีเมลในครั้งถัดไป</span>
                </div>

                <div>
                  <label class="block text-xs font-medium text-gray-400 mb-1.5">รหัสผ่านใหม่ <span class="text-rose-400">*</span></label>
                  <input
                    v-model="changePasswordForm.newPassword"
                    type="password"
                    autocomplete="new-password"
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    class="w-full bg-gray-800/80 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all"
                  >
                </div>
                <div>
                  <label class="block text-xs font-medium text-gray-400 mb-1.5">ยืนยันรหัสผ่านใหม่ <span class="text-rose-400">*</span></label>
                  <input
                    v-model="changePasswordForm.confirmPassword"
                    type="password"
                    autocomplete="new-password"
                    placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                    class="w-full bg-gray-800/80 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all"
                  >
                </div>

                <div class="flex gap-3 pt-2">
                  <button
                    type="button"
                    @click="closeChangePasswordModal"
                    class="flex-1 py-2.5 rounded-xl bg-gray-800/80 hover:bg-gray-800 border border-gray-700/60 text-sm font-medium text-gray-300 hover:text-white transition-all tap-scale touch-target"
                  >ยกเลิก</button>
                  <button
                    type="submit"
                    :disabled="isSubmittingPassword"
                    class="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-white flex items-center justify-center gap-2 tap-scale touch-target"
                  >
                    <span v-if="isSubmittingPassword" class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                    {{ isSubmittingPassword ? 'กำลังบันทึก...' : (userHasPassword ? 'เปลี่ยนรหัสผ่าน' : 'ตั้งรหัสผ่าน') }}
                  </button>
                </div>
              </form>
            </div>
          </Transition>
          <div class="absolute inset-0 z-0 bg-black/70 backdrop-blur-sm" @click="closeChangePasswordModal"></div>
        </div>
      </Transition>
    </Teleport>
  </AppTabsLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

type LineConnectionStatus = {
  connected: boolean
  lineUserId: string
  notificationsEnabled: boolean
  classRemindersEnabled: boolean
  classReminderMinutes: number
  connectedAt: string | null
}

type LineLinkCodeResponse = {
  code: string
  expiresAt: string
  expiresInSeconds: number
}

type GoogleCalendarStatus = {
  connected: boolean
  connectedAt: string | null
}

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Profile' })

const router = useRouter()
const route = useRoute()
const { currentUser: user, updateProfile, changePassword, uploadProfileImage, deleteProfileImage, setSession, normalizeProfileImageUrl } = useAuth()
const { apiFetch } = useBackendApi()
const { toastSuccess, toastError, toastWarning, confirmDelete } = useAlert()
const config = useRuntimeConfig()
const { allModules, enabledModules, isModuleEnabled, toggleModule, enableAllModules, setModules } = useUserModules()

const handleToggleModule = (modId: any, label: string) => {
  const isCurrentlyEnabled = isModuleEnabled(modId)
  if (isCurrentlyEnabled && enabledModules.value.length <= 1) {
    toastError('จำเป็นต้องเปิดใช้งานอย่างน้อย 1 ฟังก์ชัน')
    return
  }
  const success = toggleModule(modId)
  if (success) {
    if (!isCurrentlyEnabled) {
      toastSuccess(`เปิดใช้งานฟังก์ชัน "${label}" เรียบร้อยแล้ว`)
    } else {
      toastSuccess(`ปิดการใช้งานฟังก์ชัน "${label}" แล้ว`)
    }
  } else {
    toastError('ไม่สามารถปิดฟังก์ชันสุดท้ายได้')
  }
}

const handleEnableAllModules = () => {
  enableAllModules()
  toastSuccess('เปิดใช้งานทุกฟังก์ชันเรียบร้อยแล้ว')
}

const handleEnableOnlyCashflow = () => {
  setModules(['cashflow'])
  toastSuccess('ตั้งค่าเฉพาะระบบการเงินเรียบร้อยแล้ว')
}

const userMe = ref<{ 
  userId: string
  email: string
  fullName: string
  profileImageUrl?: string | null
  hasGoogle: boolean
  hasLine: boolean
  hasPassword: boolean
  oracleStorageConfigured?: boolean 
} | null>(null)
const userHasPassword = computed(() => userMe.value?.hasPassword ?? true)

// Avatar State & Handlers
const avatarFileInput = ref<HTMLInputElement | null>(null)
const isUploadingAvatar = ref(false)
const isDeletingAvatar = ref(false)
const profileImageUrl = computed(() => {
  const sourceUserId = userMe.value?.userId || user.value?.userId
  return normalizeProfileImageUrl(sourceUserId, userMe.value?.profileImageUrl || user.value?.profileImageUrl || null)
})

const triggerSelectAvatar = () => {
  if (isUploadingAvatar.value || isDeletingAvatar.value) return
  avatarFileInput.value?.click()
}

const handleAvatarFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!allowedTypes.includes(file.type)) {
    toastWarning('รองรับเฉพาะไฟล์ภาพนามสกุล JPG, PNG, WEBP, GIF เท่านั้น')
    target.value = ''
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    toastWarning('ขนาดไฟล์รูปภาพต้องไม่เกิน 5MB')
    target.value = ''
    return
  }

  isUploadingAvatar.value = true
  try {
    const res = await uploadProfileImage(file)
    if (userMe.value) {
      userMe.value.profileImageUrl = res.profileImageUrl
    }
    toastSuccess('อัปเดตรูปโปรไฟล์ไปยัง Oracle Cloud สำเร็จ')
  } catch (error: any) {
    console.error('Upload avatar error:', error)
    toastError(getRequestErrorMessage(error, 'อัปโหลดรูปโปรไฟล์ไม่สำเร็จ'))
  } finally {
    isUploadingAvatar.value = false
    target.value = ''
  }
}

const handleDeleteAvatar = async () => {
  if (isUploadingAvatar.value || isDeletingAvatar.value) return
  const confirmed = await confirmDelete('ลบรูปโปรไฟล์?', 'รูปภาพจะถูกลบออกจาก Oracle Cloud Storage และเปลี่ยนกลับเป็นรูปตัวอักษรย่อ')
  if (!confirmed) return

  isDeletingAvatar.value = true
  try {
    await deleteProfileImage()
    if (userMe.value) {
      userMe.value.profileImageUrl = null
    }
    toastSuccess('ลบรูปโปรไฟล์เรียบร้อยแล้ว')
  } catch (error: any) {
    console.error('Delete avatar error:', error)
    toastError(getRequestErrorMessage(error, 'ลบรูปโปรไฟล์ไม่สำเร็จ'))
  } finally {
    isDeletingAvatar.value = false
  }
}

// Edit Profile state
const isEditProfileModalOpen = ref(false)
const isSubmittingProfile = ref(false)
const editProfileForm = reactive({
  fullName: '',
})

// Change Password state
const isChangePasswordModalOpen = ref(false)
const isSubmittingPassword = ref(false)
const changePasswordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const isLoading = ref(true)
const errorMessage = ref('')
const isLineLoading = ref(true)
const isSavingLine = ref(false)
const isTestingLine = ref(false)
const isGeneratingLineCode = ref(false)
const lineStatus = ref<LineConnectionStatus>({
  connected: false, lineUserId: '', notificationsEnabled: false, classRemindersEnabled: false, classReminderMinutes: 15, connectedAt: null,
})
const lineLinkCode = ref<LineLinkCodeResponse | null>(null)
const lineUserIdInput = ref('')
const lineNotificationsEnabled = ref(true)
const lineClassRemindersEnabled = ref(false)
const lineClassReminderMinutes = ref(15)

const isGoogleLoading = ref(true)
const isDisconnectingGoogle = ref(false)
const googleStatus = ref<GoogleCalendarStatus>({ connected: false, connectedAt: null })
const isSyncingAllGoogle = ref(false)
const { syncAllEventsToGoogle } = useGoogleCalendarSync()

// Email Messaging (Gmail SMTP) State
const {
  getPreferences: getEmailPreferences,
  loadPreferences: loadEmailPreferences,
  savePreferences: saveEmailPreferences,
  getStatus: getEmailStatus,
  sendTestEmail: sendEmailTestRequest,
} = useEmailMessaging()
const emailPrefs = ref(getEmailPreferences())
const emailStatus = ref<EmailStatus>({
  configured: false,
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  smtpUserMasked: '',
  userEmail: '',
})
const isEmailLoading = ref(true)
const isSavingEmail = ref(false)
const isTestingEmail = ref(false)

const isEmailConfigured = computed(() => emailStatus.value.configured)

const emailStatusLabel = computed(() => {
  if (isEmailLoading.value) return 'กำลังตรวจสอบ...'
  if (isEmailConfigured.value) {
    return emailPrefs.value.enabled ? 'เชื่อมต่อแล้ว (พร้อมส่ง)' : 'ปิดการแจ้งเตือน'
  }
  return 'ยังไม่ตั้งค่า'
})


const loadEmailStatus = async () => {
  isEmailLoading.value = true
  try {
    const [status, preferences] = await Promise.all([
      getEmailStatus(),
      loadEmailPreferences(),
    ])
    emailStatus.value = status
    emailPrefs.value = preferences
    if (!emailPrefs.value.recipientEmail && user.value?.email) {
      emailPrefs.value.recipientEmail = user.value.email
    }
  } catch (error) {
    console.error('Load email status error:', error)
  } finally {
    isEmailLoading.value = false
  }
}

const handleSaveEmailSettings = async () => {
  if (isSavingEmail.value) return
  isSavingEmail.value = true
  try {
    emailPrefs.value = await saveEmailPreferences(emailPrefs.value)
    toastSuccess('บันทึกการตั้งค่าการแจ้งเตือนทาง Email เรียบร้อยแล้ว')
  } catch (error: any) {
    console.error('Save email settings error:', error)
    toastError('บันทึกการตั้งค่าไม่สำเร็จ')
  } finally {
    isSavingEmail.value = false
  }
}

const handleSendEmailTest = async () => {
  if (isTestingEmail.value) return
  isTestingEmail.value = true
  const targetRecipient = emailPrefs.value.recipientEmail || user.value?.email || ''
  try {
    const res = await sendEmailTestRequest({ to: targetRecipient })
    if (res.success) {
      toastSuccess(res.message || `ส่งอีเมลทดสอบไปยัง ${targetRecipient} เรียบร้อยแล้ว`)
    }
  } catch (error: any) {
    console.error('Test email error:', error)
    const msg = error?.data?.statusMessage || error?.message || 'ส่งอีเมลทดสอบไม่สำเร็จ กรุณาตรวจสอบ App Password ใน .env'
    toastError(msg)
  } finally {
    isTestingEmail.value = false
  }
}

let lineStatusPollingTimer: ReturnType<typeof setInterval> | number | null = null

const currentUser = computed(() => user.value)
const createEmptyLineStatus = (): LineConnectionStatus => ({ connected: false, lineUserId: '', notificationsEnabled: false, classRemindersEnabled: false, classReminderMinutes: 15, connectedAt: null })

const openEditProfileModal = () => {
  editProfileForm.fullName = currentUser.value?.fullName || ''
  isEditProfileModalOpen.value = true
}

const closeEditProfileModal = () => {
  isEditProfileModalOpen.value = false
}

const submitEditProfile = async () => {
  if (isSubmittingProfile.value) return
  const { toastSuccess, toastError, toastWarning } = useAlert()
  const name = editProfileForm.fullName.trim()
  if (!name) {
    toastWarning('กรุณาระบุชื่อ-นามสกุล')
    return
  }
  isSubmittingProfile.value = true
  try {
    const res = await updateProfile(name)
    toastSuccess(res.message || 'อัปเดตข้อมูลโปรไฟล์สำเร็จ')
    closeEditProfileModal()
  } catch (error: any) {
    console.error('Update profile error:', error)
    toastError(getRequestErrorMessage(error, 'อัปเดตโปรไฟล์ไม่สำเร็จ'))
  } finally {
    isSubmittingProfile.value = false
  }
}

const openChangePasswordModal = () => {
  changePasswordForm.currentPassword = ''
  changePasswordForm.newPassword = ''
  changePasswordForm.confirmPassword = ''
  isChangePasswordModalOpen.value = true
}

const closeChangePasswordModal = () => {
  isChangePasswordModalOpen.value = false
}

const submitChangePassword = async () => {
  if (isSubmittingPassword.value) return
  const { toastSuccess, toastError, toastWarning } = useAlert()
  const { currentPassword, newPassword, confirmPassword } = changePasswordForm
  if (userHasPassword.value && !currentPassword) {
    toastWarning('กรุณาระบุรหัสผ่านปัจจุบัน')
    return
  }
  if (!newPassword || newPassword.length < 6) {
    toastWarning('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร')
    return
  }
  if (newPassword !== confirmPassword) {
    toastWarning('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน')
    return
  }
  isSubmittingPassword.value = true
  try {
    const res = await changePassword(userHasPassword.value ? currentPassword : null, newPassword)
    toastSuccess(res.message || (userHasPassword.value ? 'เปลี่ยนรหัสผ่านสำเร็จ' : 'ตั้งรหัสผ่านสำเร็จ'))
    if (userMe.value) {
      userMe.value.hasPassword = true
    }
    closeChangePasswordModal()
  } catch (error: any) {
    console.error('Change password error:', error)
    toastError(getRequestErrorMessage(error, userHasPassword.value ? 'เปลี่ยนรหัสผ่านไม่สำเร็จ' : 'ตั้งรหัสผ่านไม่สำเร็จ'))
  } finally {
    isSubmittingPassword.value = false
  }
}

const getProfileValue = (...values: unknown[]) => {
  const matchedValue = values.find(value => typeof value === 'string' && value.trim())
  return typeof matchedValue === 'string' ? matchedValue.trim() : ''
}

const displayName = computed<string>(() => getProfileValue(currentUser.value?.fullName) || currentUser.value?.email?.split('@')[0] || '')
const avatarFallback = computed(() => displayName.value.trim().charAt(0).toUpperCase() || 'U')


const lineStatusLabel = computed(() => {
  if (!lineStatus.value.connected) return 'ยังไม่ได้เชื่อมต่อ'
  const parts = []
  if (lineStatus.value.notificationsEnabled) parts.push('แจ้งงาน/กิจกรรม')
  if (lineStatus.value.classRemindersEnabled) parts.push('แจ้งคาบเรียน')
  return parts.length > 0 ? `เชื่อมต่อแล้ว · ${parts.join(' + ')}` : 'เชื่อมต่อแล้ว · ปิดการแจ้งเตือน'
})


const googleStatusLabel = computed(() => googleStatus.value.connected ? 'เชื่อมต่อแล้ว' : 'ยังไม่ได้เชื่อมต่อ')


const lineLinkCodeExpiresAtText = computed(() => lineLinkCode.value?.expiresAt ? new Date(lineLinkCode.value.expiresAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }) : '-')
const hasLineLinkCode = computed(() => Boolean(lineLinkCode.value?.code))
const lineBotDisplayName = computed(() => config.public.line?.botDisplayName?.trim() || 'MyLife Bot')
const lineBotAddFriendUrl = computed(() => config.public.line?.botAddFriendUrl?.trim() || '')

const normalizeLineUserIdInput = (value: string) => {
  const normalized = value.trim()
  return /^U[0-9a-f]{32}$/i.test(normalized) ? normalized : ''
}

const getRequestErrorMessage = (error: any, fallbackMessage: string) => error?.data?.statusMessage || error?.statusMessage || error?.message || fallbackMessage

const getLineSettingsStorageKey = (userId?: string) => {
  return userId ? `mylife_line_class_settings_${userId}` : 'mylife_line_class_settings'
}

const loadLocalLineClassSettings = () => {
  if (typeof window === 'undefined') return { enabled: false, minutes: 15 }
  try {
    const key = getLineSettingsStorageKey(currentUser.value?.userId)
    const raw = localStorage.getItem(key) || localStorage.getItem('mylife_line_class_settings')
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        enabled: Boolean(parsed.enabled),
        minutes: Number(parsed.minutes) || 15,
      }
    }
  } catch (e) {
    console.error('Failed to read line class settings from localStorage:', e)
  }
  return { enabled: false, minutes: 15 }
}

const saveLocalLineClassSettings = (enabled: boolean, minutes: number) => {
  if (typeof window === 'undefined') return
  try {
    const key = getLineSettingsStorageKey(currentUser.value?.userId)
    const data = JSON.stringify({ enabled, minutes })
    localStorage.setItem(key, data)
    localStorage.setItem('mylife_line_class_settings', data)
  } catch (e) {
    console.error('Failed to save line class settings to localStorage:', e)
  }
}

const syncLineForm = () => {
  const localClassSettings = loadLocalLineClassSettings()
  lineUserIdInput.value = lineStatus.value.lineUserId
  lineNotificationsEnabled.value = lineStatus.value.connected ? lineStatus.value.notificationsEnabled : true
  lineClassRemindersEnabled.value = lineStatus.value.connected ? (lineStatus.value.classRemindersEnabled ?? localClassSettings.enabled) : false
  lineClassReminderMinutes.value = lineStatus.value.connected ? (lineStatus.value.classReminderMinutes ?? localClassSettings.minutes) : 15
}

const stopLineStatusPolling = () => {
  if (lineStatusPollingTimer) { clearInterval(lineStatusPollingTimer); lineStatusPollingTimer = null }
}

const loadLineStatus = async (options: { silent?: boolean, notifyOnConnect?: boolean } = {}) => {
  const shouldShowLoader = !options.silent
  const wasConnected = lineStatus.value.connected
  if (shouldShowLoader) isLineLoading.value = true
  try {
    const res = await $fetch<LineConnectionStatus>('/api/line/status')
    const localClassSettings = loadLocalLineClassSettings()
    lineStatus.value = {
      ...res,
      classRemindersEnabled: res.classRemindersEnabled ?? (res.connected ? localClassSettings.enabled : false),
      classReminderMinutes: res.classReminderMinutes ?? (res.connected ? localClassSettings.minutes : 15),
    }
    syncLineForm()
    if (lineStatus.value.connected) {
      stopLineStatusPolling()
      lineLinkCode.value = null
      if (options.notifyOnConnect && !wasConnected) toastSuccess('เชื่อมต่อ LINE สำเร็จแล้ว')
    }
  } catch (error: any) {
    console.error('Load line status error:', error)
    if (!options.silent) lineStatus.value = createEmptyLineStatus()
  } finally {
    if (shouldShowLoader) isLineLoading.value = false
  }
}

const startLineStatusPolling = () => {
  if (!import.meta.client) return
  stopLineStatusPolling()
  lineStatusPollingTimer = window.setInterval(async () => {
    if (!lineLinkCode.value) { stopLineStatusPolling(); return }
    if (new Date(lineLinkCode.value.expiresAt).getTime() <= Date.now()) { lineLinkCode.value = null; stopLineStatusPolling(); return }
    await loadLineStatus({ silent: true, notifyOnConnect: true })
  }, 4000)
}

const copyTextToClipboard = async (text: string, successMessage: string) => {
  if (!import.meta.client || !navigator.clipboard) { toastError('เบราว์เซอร์ยังไม่รองรับการคัดลอก'); return false }
  try { await navigator.clipboard.writeText(text); toastSuccess(successMessage); return true }
  catch (error) { console.error('Clipboard write error:', error); toastError('คัดลอกข้อความไม่สำเร็จ'); return false }
}

const copyLineLinkCode = async () => {
  if (!lineLinkCode.value?.code) return
  await copyTextToClipboard(lineLinkCode.value.code, 'คัดลอกข้อความเชื่อม LINE แล้ว')
}

const getLineShareUrl = (message: string) => `https://line.me/R/msg/text/?${encodeURIComponent(message)}`
const openLineComposer = (message: string) => { if (!import.meta.client) return; window.open(getLineShareUrl(message), '_blank', 'noopener,noreferrer') }

const saveLineConnection = async (lineUserId: string) => {
  const updated = await $fetch<LineConnectionStatus>('/api/line/connect', {
    method: 'POST', body: {
      lineUserId,
      notificationsEnabled: lineNotificationsEnabled.value,
      classRemindersEnabled: lineClassRemindersEnabled.value,
      classReminderMinutes: lineClassReminderMinutes.value,
    },
  })
  saveLocalLineClassSettings(lineClassRemindersEnabled.value, lineClassReminderMinutes.value)
  lineLinkCode.value = null
  stopLineStatusPolling()
  return {
    ...updated,
    classRemindersEnabled: lineClassRemindersEnabled.value,
    classReminderMinutes: lineClassReminderMinutes.value,
  }
}

const generateLineLinkCode = async (options: { openLine?: boolean } = {}) => {
  if (isGeneratingLineCode.value || isSavingLine.value || isTestingLine.value) return
  isGeneratingLineCode.value = true
  try {
    lineLinkCode.value = await $fetch<LineLinkCodeResponse>('/api/line/link-code', {
      method: 'POST', body: {
        notificationsEnabled: lineNotificationsEnabled.value,
        classRemindersEnabled: lineClassRemindersEnabled.value,
        classReminderMinutes: lineClassReminderMinutes.value,
      },
    })
    await copyTextToClipboard(lineLinkCode.value.code, 'คัดลอกข้อความเชื่อม LINE แล้ว')
    if (options.openLine) openLineComposer(lineLinkCode.value.code)
    startLineStatusPolling()
  } catch (error: any) {
    console.error('Generate line link code error:', error)
    toastError(getRequestErrorMessage(error, 'สร้างโค้ดเชื่อมต่อ LINE ไม่สำเร็จ'))
  } finally {
    isGeneratingLineCode.value = false
  }
}

const openLineForConnection = async () => {
  if (lineLinkCode.value?.code) { openLineComposer(lineLinkCode.value.code); return }
  await generateLineLinkCode({ openLine: true })
}

const refreshLineStatus = async () => {
  await loadLineStatus({ notifyOnConnect: true })
  if (!lineStatus.value.connected) toastError('ยังไม่พบการเชื่อมต่อ LINE')
}

const connectLine = async () => {
  if (isSavingLine.value || isTestingLine.value) return
  const lineUserId = normalizeLineUserIdInput(lineUserIdInput.value)
  if (!lineUserId) { toastError('กรุณากรอก LINE User ID ให้ถูกต้อง'); return }
  isSavingLine.value = true
  try {
    const updated = await saveLineConnection(lineUserId)
    lineStatus.value = updated
    syncLineForm()
    toastSuccess('บันทึกการเชื่อมต่อ LINE สำเร็จ')
  }
  catch (error: any) { console.error('Connect line error:', error); toastError(getRequestErrorMessage(error, 'เชื่อมต่อ LINE ไม่สำเร็จ')) }
  finally { isSavingLine.value = false }
}

const saveLinePreferences = async () => {
  if (!lineStatus.value.connected || isSavingLine.value || isTestingLine.value) return
  isSavingLine.value = true
  try {
    const updated = await saveLineConnection(lineStatus.value.lineUserId)
    // อัปเดต lineStatus จากค่าที่บันทึกสำเร็จ แทนที่จะ sync จาก server
    lineStatus.value = updated
    toastSuccess('บันทึกการตั้งค่าแจ้งเตือน LINE แล้ว')
  }
  catch (error: any) { console.error('Save line preferences error:', error); toastError(getRequestErrorMessage(error, 'บันทึกการตั้งค่าแจ้งเตือนไม่สำเร็จ')) }
  finally { isSavingLine.value = false }
}

const disconnectLine = async () => {
  if (!lineStatus.value.connected || isSavingLine.value || isTestingLine.value) return
  isSavingLine.value = true
  try {
    lineStatus.value = await $fetch<LineConnectionStatus>('/api/line/disconnect', { method: 'POST' })
    saveLocalLineClassSettings(false, 15)
    syncLineForm()
    toastSuccess('ยกเลิกการเชื่อมต่อ LINE แล้ว')
  }
  catch (error: any) { console.error('Disconnect line error:', error); toastError(getRequestErrorMessage(error, 'ยกเลิกการเชื่อมต่อ LINE ไม่สำเร็จ')) }
  finally { isSavingLine.value = false }
}

const sendLineTestMessage = async () => {
  if (!lineStatus.value.connected || isSavingLine.value || isTestingLine.value) return
  isTestingLine.value = true
  try { await $fetch('/api/line/test', { method: 'POST' }); toastSuccess('ส่งข้อความทดสอบไปที่ LINE แล้ว') }
  catch (error: any) { console.error('Test line message error:', error); toastError(getRequestErrorMessage(error, 'ส่งข้อความทดสอบไม่สำเร็จ')) }
  finally { isTestingLine.value = false }
}

const loadGoogleStatus = async () => {
  isGoogleLoading.value = true
  try {
    googleStatus.value = await $fetch<GoogleCalendarStatus>('/api/google/status')
  } catch (error) {
    console.error('Load Google Calendar status error:', error)
    googleStatus.value = { connected: false, connectedAt: null }
  } finally {
    isGoogleLoading.value = false
  }
}

const refreshGoogleStatus = async () => {
  await loadGoogleStatus()
  if (!googleStatus.value.connected) toastError('ยังไม่พบการเชื่อมต่อ Google Calendar')
}

const disconnectGoogle = async () => {
  if (!googleStatus.value.connected || isDisconnectingGoogle.value) return
  isDisconnectingGoogle.value = true
  try {
    googleStatus.value = await $fetch<GoogleCalendarStatus>('/api/google/disconnect', { method: 'POST' })
    toastSuccess('ยกเลิกการเชื่อมต่อ Google Calendar แล้ว')
  } catch (error: any) {
    console.error('Disconnect Google Calendar error:', error)
    toastError(getRequestErrorMessage(error, 'ยกเลิกการเชื่อมต่อ Google Calendar ไม่สำเร็จ'))
  } finally {
    isDisconnectingGoogle.value = false
  }
}

const syncAllEvents = async () => {
  if (isSyncingAllGoogle.value) return
  isSyncingAllGoogle.value = true
  try {
    const res = await syncAllEventsToGoogle()
    if (res.success) {
      if (res.processedCount === 0) {
        toastSuccess('ไม่มีกิจกรรมย้อนหลังที่ค้างการซิงค์')
      } else {
        toastSuccess(`ซิงค์กิจกรรมย้อนหลังสำเร็จทั้งหมด ${res.processedCount} รายการ`)
      }
    } else {
      if (res.reason === 'not_connected') {
        toastError('กรุณาเชื่อมต่อ Google Calendar ก่อนซิงค์กิจกรรม')
      } else {
        toastError(`ซิงค์สำเร็จ ${res.processedCount} รายการ, ล้มเหลว ${res.failedCount} รายการ`)
      }
    }
  } catch (error: any) {
    console.error('Sync all events error:', error)
    toastError(getRequestErrorMessage(error, 'เกิดข้อผิดพลาดในการซิงค์กิจกรรมย้อนหลัง'))
  } finally {
    isSyncingAllGoogle.value = false
  }
}

const consumeGoogleRedirectStatus = () => {
  const googleQuery = route.query.google
  const reasonQuery = typeof route.query.reason === 'string' ? route.query.reason : ''
  if (!googleQuery) return
  if (googleQuery === 'success') {
    toastSuccess('เชื่อมต่อ Google Calendar สำเร็จแล้ว')
  } else if (googleQuery === 'error') {
    toastError(reasonQuery ? `เชื่อมต่อ Google Calendar ไม่สำเร็จ: ${reasonQuery}` : 'เชื่อมต่อ Google Calendar ไม่สำเร็จ กรุณาลองใหม่')
  }
  const { google, reason, ...restQuery } = route.query
  router.replace({ query: restQuery })
}

const loadProfile = async () => {
  isLoading.value = true; errorMessage.value = ''
  try {
    if (!user.value) { await router.push('/login'); return }
    const me = await apiFetch<{ 
      userId: string; 
      email: string; 
      fullName: string; 
      profileImageUrl?: string | null; 
      hasGoogle: boolean; 
      hasLine: boolean; 
      hasPassword: boolean; 
      oracleStorageConfigured?: boolean;
      enabledModules?: string;
      modules?: AppModuleId[];
    }>('/api/Auth/me')
    userMe.value = {
      ...me,
      profileImageUrl: normalizeProfileImageUrl(me.userId, me.profileImageUrl),
    }
    if (user.value?.token) {
      setSession({
        message: '',
        token: user.value.token,
        userId: me.userId,
        email: me.email,
        fullName: me.fullName,
        profileImageUrl: me.profileImageUrl ?? null,
        enabledModules: me.enabledModules ?? null,
        modules: me.modules ?? null,
      })
    }
  } catch (error: any) {
    console.error('Load profile error:', error)
    errorMessage.value = error?.message || 'โหลดข้อมูลโปรไฟล์ไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => { loadProfile(); loadLineStatus(); loadGoogleStatus(); loadEmailStatus(); consumeGoogleRedirectStatus() })
onBeforeUnmount(() => { stopLineStatusPolling() })

// --- Redesigned layout helpers -------------------------------------------
const MODULE_ICON_PATHS: Record<string, string> = {
  cashflow: '<path d="M4 7h16v11H4zM4 11h16M15 15h2"/>',
  'study-schedule': '<path d="M4 6h16M4 12h16M4 18h10"/>',
  todos: '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="m9 12 2 2 4-4"/>',
  tasks: '<path d="m5 12 4 4 10-10"/>',
  events: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  notes: '<path d="M5 4h10l4 4v12H5zM9 12h6M9 16h4"/>',
}
const moduleIconPath = (id: string) => MODULE_ICON_PATHS[id] || '<circle cx="12" cy="12" r="8"/>'

const openPanel = ref<'line' | 'google' | null>(null)
const togglePanel = (panel: 'line' | 'google') => {
  openPanel.value = openPanel.value === panel ? null : panel
}

// One reminder-time select drives both channels.
const classReminderMinutes = computed({
  get: () => emailPrefs.value.classReminderMinutes,
  set: (minutes: number) => {
    emailPrefs.value.classReminderMinutes = minutes
    lineClassReminderMinutes.value = minutes
  },
})

type NotifyRow = {
  key: string
  label: string
  hint: string
  line: { get: () => boolean, set: (v: boolean) => void } | null
  email: { get: () => boolean, set: (v: boolean) => void }
}

// LINE only has two flags: class reminders, and "task/event changed" (shared by both rows).
const lineChangeFlag = {
  get: () => lineNotificationsEnabled.value,
  set: (v: boolean) => { lineNotificationsEnabled.value = v },
}
const notifyRows = computed<NotifyRow[]>(() => [
  { key: 'class', label: 'คาบเรียน', hint: 'เตือนก่อนเริ่มคาบ',
    line: { get: () => lineClassRemindersEnabled.value, set: (v) => { lineClassRemindersEnabled.value = v } },
    email: { get: () => emailPrefs.value.classReminders, set: (v) => { emailPrefs.value.classReminders = v } } },
  { key: 'event', label: 'กิจกรรม', hint: 'ตามเวลาที่ตั้ง',
    line: lineChangeFlag,
    email: { get: () => emailPrefs.value.eventReminders, set: (v) => { emailPrefs.value.eventReminders = v } } },
  { key: 'task', label: 'งาน/การบ้าน', hint: 'ใกล้ครบกำหนด',
    line: lineChangeFlag,
    email: { get: () => emailPrefs.value.taskReminders, set: (v) => { emailPrefs.value.taskReminders = v } } },
  { key: 'bill', label: 'บิลประจำ', hint: 'รายเดือน', line: null,
    email: { get: () => emailPrefs.value.billReminders, set: (v) => { emailPrefs.value.billReminders = v } } },
  { key: 'note', label: 'โน้ตเตือนความจำ', hint: 'ตามวันเวลาที่ตั้ง', line: null,
    email: { get: () => emailPrefs.value.noteReminders, set: (v) => { emailPrefs.value.noteReminders = v } } },
])

const handleSaveNotifications = async () => {
  await Promise.all([
    handleSaveEmailSettings(),
    lineStatus.value.connected ? saveLinePreferences() : Promise.resolve(),
  ])
}

const handleSendNotificationTest = async () => {
  const tasks: Promise<unknown>[] = []
  if (lineStatus.value.connected) tasks.push(sendLineTestMessage())
  if (isEmailConfigured.value) tasks.push(handleSendEmailTest())
  if (!tasks.length) {
    toastWarning('ยังไม่มีช่องทางที่พร้อมส่ง กรุณาเชื่อมต่อ LINE หรือตั้งค่าอีเมลก่อน')
    return
  }
  await Promise.all(tasks)
}
</script>

<style scoped>
.pf-page{max-width:64rem;margin:0 auto;padding:1.25rem 1rem 4rem}
@media(min-width:768px){.pf-page{padding:2rem 2rem 4rem}}
.hidden{display:none}

/* identity */
.pf-me{display:flex;align-items:center;gap:.875rem;padding:1rem;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:1rem;box-shadow:var(--shadow-md)}
.pf-avatar{position:relative;width:3.5rem;height:3.5rem;min-width:3.5rem;min-height:3.5rem;padding:0;border-radius:.9rem;background:var(--brand-soft);color:var(--brand-ink);border:1px solid var(--brand-border);display:grid;place-items:center;font-weight:700;font-size:1.35rem;flex:none;overflow:visible;cursor:pointer}
.pf-avatar img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;border-radius:inherit}
.pf-avatar-cam{position:absolute;right:-5px;bottom:-5px;width:1.35rem;height:1.35rem;border-radius:.45rem;background:var(--brand);color:var(--brand-on);display:grid;place-items:center;border:2px solid var(--bg-card)}
.pf-avatar-busy{position:absolute;inset:0;border-radius:inherit;background:rgba(0,0,0,.45);display:grid;place-items:center}
.pf-me-text{flex:1;min-width:0;text-align:left;cursor:pointer}
.pf-me-text h1{font-size:1.05rem;font-weight:700;color:var(--text-primary)}
.pf-me-text p{font-size:.8rem;color:var(--text-secondary);overflow-wrap:anywhere}
.pf-chev{color:var(--text-muted);flex:none;transition:transform .15s}
.pf-chev-open{transform:rotate(90deg)}

.pf-error{margin-top:1rem;padding:.75rem 1rem;border-radius:.75rem;font-size:.85rem;color:var(--ink-amber);background:rgba(147,112,61,.1);border:1px solid rgba(147,112,61,.3)}
.pf-loading{display:flex;align-items:center;justify-content:center;gap:.6rem;padding:4rem 0;color:var(--text-muted);font-size:.9rem}
.pf-loading-sm{padding:2rem 0}
.pf-spin{width:1.1rem;height:1.1rem;border-radius:50%;border:2px solid var(--border-default);border-top-color:var(--brand);animation:pf-rot .8s linear infinite;display:inline-block}
@keyframes pf-rot{to{transform:rotate(360deg)}}

/* layout */
.pf-grid{display:grid;gap:1.75rem;margin-top:1.5rem}
@media(min-width:900px){.pf-grid{grid-template-columns:1fr 1.15fr;align-items:start}}
.pf-col{display:grid;gap:1.75rem}

/* sections / lists */
.pf-sec-h{display:flex;align-items:baseline;justify-content:space-between;margin:0 .25rem .5rem}
.pf-sec-h h2{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted)}
.pf-meta{font-family:var(--font-mono);font-size:.75rem;color:var(--text-muted)}
.pf-list{background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:1rem;box-shadow:var(--shadow-md);overflow:hidden}
.pf-row{display:flex;align-items:center;gap:.75rem;padding:.8rem 1rem;min-height:3.25rem;width:100%;text-align:left;color:var(--text-primary)}
.pf-row+.pf-row,.pf-row+.pf-panel,.pf-panel+.pf-row{border-top:1px solid var(--border-subtle)}
.pf-row-btn{cursor:pointer;transition:background .15s}
.pf-row-btn:hover{background:var(--bg-hover)}
.pf-row-btn:disabled{opacity:.5;cursor:default}
.pf-row-flush{padding-left:0;padding-right:0}
.pf-ic{width:1.25rem;height:1.25rem;color:var(--text-secondary);flex:none}
.pf-t{flex:1;min-width:0;font-size:.92rem}
.pf-t small{display:block;font-size:.75rem;color:var(--text-muted);overflow-wrap:anywhere}
.pf-v,.pf-st{font-size:.8rem;color:var(--text-secondary);flex:none}
.pf-dim .pf-t,.pf-dim .pf-ic{opacity:.55}
.pf-danger{color:var(--ink-rose)}
.pf-danger .pf-ic{color:inherit}
.pf-foot{display:flex;gap:1rem;margin:.5rem .25rem 0}
.pf-link{font-size:.8rem;font-weight:600;color:var(--brand-ink);cursor:pointer}
.pf-link:hover{text-decoration:underline}

/* switch + checkbox */
.pf-sw{width:2.6rem;height:1.5rem;border-radius:99px;background:var(--border-default);padding:2px;display:flex;flex:none;cursor:pointer;transition:background .2s}
.pf-sw::after{content:"";width:1.25rem;height:1.25rem;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .2s}
.pf-sw[aria-checked="true"]{background:var(--brand)}
.pf-sw[aria-checked="true"]::after{transform:translateX(1.1rem)}
.pf-sw:disabled,.pf-chk:disabled{opacity:.4;cursor:not-allowed}
.pf-chk{width:1.4rem;height:1.4rem;border-radius:.45rem;border:1.5px solid var(--border-default);background:var(--bg-card);display:grid;place-items:center;color:transparent;cursor:pointer;transition:.15s}
.pf-chk svg{width:.9rem;height:.9rem}
.pf-chk[aria-checked="true"]{background:var(--brand);border-color:var(--brand);color:var(--brand-on)}
.pf-sw:focus-visible,.pf-chk:focus-visible,.pf-btn:focus-visible,.pf-me-text:focus-visible,.pf-avatar:focus-visible,.pf-row-btn:focus-visible,.pf-link:focus-visible{outline:2px solid var(--brand);outline-offset:2px}

/* matrix */
.pf-matrix{display:grid;grid-template-columns:1fr 4rem 4rem;align-items:center}
.pf-matrix>*{padding:.7rem 0;border-top:1px solid var(--border-subtle)}
.pf-matrix>.pf-hd{border-top:0;padding:.75rem 0 .5rem;font-size:.72rem;font-weight:700;letter-spacing:.04em;color:var(--text-muted);text-align:center}
.pf-lbl{padding-left:1rem !important;font-size:.92rem;font-weight:500;color:var(--text-primary)}
.pf-lbl small{display:block;font-weight:400;font-size:.75rem;color:var(--text-muted)}
.pf-cell{display:grid;place-items:center}
.pf-na{color:var(--text-muted)}
.pf-note{padding:.6rem 1rem;font-size:.72rem;color:var(--text-muted);border-top:1px solid var(--border-subtle)}
.pf-opts{padding:0 1rem;border-top:1px solid var(--border-subtle)}
.pf-opts .pf-row+.pf-row{border-top:1px solid var(--border-subtle)}
.pf-input{font:inherit;font-size:.82rem;color:var(--text-primary);background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:.6rem;padding:.4rem .6rem}
.pf-input:focus{outline:2px solid var(--brand);outline-offset:1px}
.pf-input-email{width:13rem;max-width:55%}
.pf-actions{display:flex;justify-content:flex-end;gap:.5rem;padding:.75rem 1rem;border-top:1px solid var(--border-subtle);background:var(--bg-elevated)}

/* buttons */
.pf-btn{display:inline-flex;align-items:center;justify-content:center;padding:.5rem 1rem;border-radius:.65rem;font-size:.8rem;font-weight:600;border:1px solid var(--border-default);background:var(--bg-card);color:var(--text-primary);cursor:pointer;transition:background .15s}
.pf-btn:hover{background:var(--bg-hover)}
.pf-btn:disabled{opacity:.5;cursor:default}
.pf-btn-pri{background:var(--brand);border-color:var(--brand);color:var(--brand-on)}
.pf-btn-pri:hover{background:var(--brand);filter:brightness(1.08)}
.pf-btn-danger{color:var(--ink-rose);border-color:rgba(172,77,90,.35)}

/* connections */
.pf-dot{width:.5rem;height:.5rem;border-radius:50%;flex:none}
.pf-dot-on{background:var(--ink-emerald)}
.pf-dot-off{border:1.5px solid var(--text-muted)}
.pf-panel{padding:.9rem 1rem 1rem;background:var(--bg-elevated);display:grid;gap:.75rem}
.pf-panel-text{font-size:.82rem;color:var(--text-secondary)}
.pf-panel-actions{display:flex;flex-wrap:wrap;gap:.5rem}
.pf-kv{display:flex;justify-content:space-between;font-size:.8rem;color:var(--text-secondary)}
.pf-kv code{font-family:var(--font-mono);color:var(--text-primary)}
.pf-steps{margin:0;padding-left:1.1rem;font-size:.8rem;color:var(--text-secondary);display:grid;gap:.15rem}
.pf-code{padding:.6rem;border-radius:.65rem;border:1px solid var(--border-subtle);background:var(--bg-card)}
.pf-code textarea{width:100%;resize:none;font-family:var(--font-mono);font-size:.75rem;color:var(--text-primary);background:transparent;border:0;outline:none}
.pf-code-foot{display:flex;justify-content:space-between;align-items:center;font-size:.72rem;color:var(--text-muted)}
</style>
