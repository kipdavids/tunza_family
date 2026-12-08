<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" @click.self="close">
    <div
      class="rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 border transition-colors duration-300 invoice-printable"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Top Actions Bar (Hidden during print) -->
      <div class="flex items-center justify-between pb-6 border-b print:hidden" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
        <div class="flex items-center space-x-2">
          <span class="text-xl">🧾</span>
          <span class="text-sm font-bold" :style="{ color: 'var(--ink, #12233a)' }">Official Payment Receipt</span>
        </div>
        <div class="flex items-center space-x-2">
          <button
            @click="printReceipt"
            class="px-3.5 py-1.5 rounded-xl text-white text-xs font-bold flex items-center space-x-1.5 transition shadow active:scale-95"
            :style="{
              backgroundColor: 'var(--accent-primary, #1d8f76)',
              boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
            }"
          >
            <span>🖨️</span>
            <span>Print / PDF</span>
          </button>
          <button
            @click="close"
            class="p-1.5 rounded-xl border transition hover:opacity-75"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink-soft, #64748b)'
            }"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="py-16 text-center" :style="{ color: 'var(--ink-soft, #64748b)' }">
        <div class="inline-block animate-spin text-2xl mb-2">⏳</div>
        <p class="text-xs">Loading receipt details...</p>
      </div>

      <!-- Invoice Content -->
      <div v-else-if="invoice" class="pt-6 space-y-6">
        <!-- Header: Logo & Invoice Status -->
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-6" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
          <div class="flex items-center space-x-3">
            <div
              class="w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shadow-sm"
              :style="{
                backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                borderColor: 'var(--teal, #1d8f76)'
              }"
            >
              🛡️
            </div>
            <div>
              <h2 class="text-lg font-black tracking-tight" :style="{ color: 'var(--ink, #12233a)' }">Tunza Family Media</h2>
              <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Dukadash Technologies Ltd • Nairobi, Kenya</p>
            </div>
          </div>
          <div class="text-left sm:text-right">
            <div class="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30">
              <span>✓ PAID</span>
            </div>
            <p class="text-xs font-mono font-bold mt-1" :style="{ color: 'var(--ink, #12233a)' }">{{ invoice.invoice_number }}</p>
          </div>
        </div>

        <!-- Meta Details: From & To -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <!-- Billed To -->
          <div
            class="p-4 rounded-2xl border"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #e2e8f0)'
            }"
          >
            <p class="text-[10px] font-bold uppercase tracking-wider mb-2" :style="{ color: 'var(--teal, #1d8f76)' }">Billed To (Subscriber)</p>
            <p class="font-bold text-sm" :style="{ color: 'var(--ink, #12233a)' }">{{ invoice.customer?.household_name || 'Tunza Household' }}</p>
            <p v-if="invoice.customer?.billing_phone" class="mt-0.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Phone: {{ invoice.customer.billing_phone }}</p>
            <p v-if="invoice.customer?.billing_email" :style="{ color: 'var(--ink-soft, #64748b)' }">Email: {{ invoice.customer.billing_email }}</p>
            <p v-if="invoice.customer?.kra_pin" class="mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">KRA PIN: {{ invoice.customer.kra_pin }}</p>
          </div>

          <!-- Payment Info -->
          <div
            class="p-4 rounded-2xl border"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #e2e8f0)'
            }"
          >
            <p class="text-[10px] font-bold uppercase tracking-wider mb-2" :style="{ color: 'var(--teal, #1d8f76)' }">Payment Details</p>
            <div class="space-y-1">
              <div class="flex justify-between">
                <span :style="{ color: 'var(--ink-soft, #64748b)' }">M-Pesa Receipt:</span>
                <span class="font-mono font-bold text-emerald-600">{{ invoice.mpesa_receipt || 'STK Verified' }}</span>
              </div>
              <div class="flex justify-between">
                <span :style="{ color: 'var(--ink-soft, #64748b)' }">Date Issued:</span>
                <span :style="{ color: 'var(--ink, #12233a)' }">{{ formatDate(invoice.created_at) }}</span>
              </div>
              <div class="flex justify-between">
                <span :style="{ color: 'var(--ink-soft, #64748b)' }">Valid Through:</span>
                <span :style="{ color: 'var(--ink, #12233a)' }">{{ formatDate(invoice.period_end) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Line Item Table -->
        <div class="overflow-hidden rounded-2xl border" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
          <table class="w-full text-left text-xs">
            <thead class="border-b" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)' }">
              <tr>
                <th class="p-3.5">Description</th>
                <th class="p-3.5 text-center">Period</th>
                <th class="p-3.5 text-right">Amount (KES)</th>
              </tr>
            </thead>
            <tbody class="divide-y" :style="{ borderColor: 'var(--line, #e2e8f0)', backgroundColor: 'var(--card, #ffffff)' }">
              <tr>
                <td class="p-3.5">
                  <p class="font-bold" :style="{ color: 'var(--ink, #12233a)' }">{{ invoice.plan_name || 'Tunza Household Subscription' }}</p>
                  <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Full household access, unlimited profiles &amp; curated video pools</p>
                </td>
                <td class="p-3.5 text-center" :style="{ color: 'var(--ink-soft, #64748b)' }">
                  {{ formatDateShort(invoice.period_start) }} – {{ formatDateShort(invoice.period_end) }}
                </td>
                <td class="p-3.5 text-right font-bold text-sm" :style="{ color: 'var(--ink, #12233a)' }">
                  {{ invoice.amount_formatted }}
                </td>
              </tr>
            </tbody>
            <tfoot class="font-bold border-t" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #e2e8f0)' }">
              <tr>
                <td colspan="2" class="p-3.5 text-right" :style="{ color: 'var(--ink-soft, #64748b)' }">Total Paid (KES):</td>
                <td class="p-3.5 text-right text-emerald-600 text-base font-black">{{ invoice.amount_formatted }}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- Footer Notice -->
        <div class="pt-4 border-t text-[11px] text-center space-y-1" :style="{ borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink-soft, #64748b)' }">
          <p>Thank you for keeping your family safe with Tunza. Valid for household, educational, or private viewing.</p>
          <p>For questions or VAT exemptions, reach out via WhatsApp/support@tunza.dukadash.co.ke</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { api } from '../services/api';

const props = defineProps({
  isOpen: Boolean,
  invoiceId: String
});

const emit = defineEmits(['close']);

const loading = ref(false);
const invoice = ref(null);

watch(() => props.isOpen, async (open) => {
  if (open && props.invoiceId) {
    loading.value = true;
    try {
      const data = await api.getInvoice(props.invoiceId);
      invoice.value = data.invoice;
    } catch (err) {
      console.error('Error loading invoice:', err);
    } finally {
      loading.value = false;
    }
  }
});

function close() {
  emit('close');
}

function printReceipt() {
  window.print();
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function formatDateShort(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short'
  });
}
</script>

<style scoped>
@media print {
  body * {
    visibility: hidden;
  }
  .invoice-printable, .invoice-printable * {
    visibility: visible;
  }
  .invoice-printable {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    background: white !important;
    color: black !important;
    border: none !important;
    box-shadow: none !important;
  }
}
</style>
