import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StayDateRangePicker } from '../../../src/components/StayDateRangePicker';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  Divider,
  InputField,
  ScreenWrapper,
  StatusBanner,
  Stepper,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import {
  formatDateTime,
  formatFullDate,
  formatInrFromPaise,
  getBookingStatusMeta,
  getSettlementStatusMeta,
  isValidIsoDateRange,
} from '../../../src/utils/format';

export default function HostBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    bookings,
    apartments,
    respondToBookingRequest,
    assignUnitToBooking,
    updateHostBookingDetails,
    verifyCheckIn,
    verifyCheckOut,
    markNoShow,
    advanceDemoSettlementClock8h,
    startConversationForBooking,
    sendHostReachOut,
  } = useAppState();
  const [notice, setNotice] = useState<string | undefined>();

  const booking = bookings.find((b) => b.id === id);
  const apt = apartments.find((a) => a.id === booking?.apartmentId);

  const [editingGuest, setEditingGuest] = useState(false);
  const [gName, setGName] = useState(booking?.guestName || '');
  const [gPhone, setGPhone] = useState(booking?.guestPhone || '');
  const [gEmail, setGEmail] = useState(booking?.guestEmail || '');
  const [gIn, setGIn] = useState(booking?.checkInDate || '');
  const [gOut, setGOut] = useState(booking?.checkOutDate || '');
  const [gAdults, setGAdults] = useState(booking?.adults || 1);
  const [gReq, setGReq] = useState(booking?.specialRequests || '');
  const [gHostNotes, setGHostNotes] = useState(booking?.hostNotes || '');
  const [gAmountInr, setGAmountInr] = useState(
    String(Math.round((booking?.grossAmountPaise || 0) / 100))
  );
  const [editError, setEditError] = useState<string | undefined>();

  const [customReachMsg, setCustomReachMsg] = useState('');

  useEffect(() => {
    if (booking) {
      setGName(booking.guestName);
      setGPhone(booking.guestPhone);
      setGEmail(booking.guestEmail);
      setGIn(booking.checkInDate);
      setGOut(booking.checkOutDate);
      setGAdults(booking.adults);
      setGReq(booking.specialRequests || '');
      setGHostNotes(booking.hostNotes || '');
      setGAmountInr(String(Math.round(booking.grossAmountPaise / 100)));
    }
  }, [booking?.id]);

  if (!booking || !apt) {
    return (
      <ScreenWrapper>
        <AppHeader title="Reservation" onBack={() => router.back()} />
        <Text style={{ padding: 20 }}>Booking not found.</Text>
      </ScreenWrapper>
    );
  }

  const bMeta = getBookingStatusMeta(booking.status);
  const sMeta = getSettlementStatusMeta(booking.settlementStatus);

  const handleSaveGuestEdits = () => {
    if (!gName.trim() || !gPhone.trim()) {
      setEditError('Guest name and phone are required.');
      return;
    }
    if (!isValidIsoDateRange(gIn, gOut)) {
      setEditError('Check-out must be after Check-in (YYYY-MM-DD).');
      return;
    }
    setEditError(undefined);
    updateHostBookingDetails(booking.id, {
      guestName: gName.trim(),
      guestPhone: gPhone.trim(),
      guestEmail: gEmail.trim() || booking.guestEmail,
      checkInDate: gIn.trim(),
      checkOutDate: gOut.trim(),
      adults: gAdults,
      specialRequests: gReq.trim() || undefined,
      hostNotes: gHostNotes.trim() || undefined,
      grossAmountPaise: Math.max(500, Number(gAmountInr) || Math.round(booking.grossAmountPaise / 100)) * 100,
    });
    setEditingGuest(false);
    setNotice('Updated custom guest & stay details.');
  };

  return (
    <ScreenWrapper keyboardAvoid>
      <DemoBanner roleLabel="HOST STAY OPS" note="Custom guest edits, reach-out & Admin Escrow +8h" />
      <AppHeader
        title={booking.reference}
        subtitle={`${booking.guestName} • ${booking.apartmentTitle}`}
        onBack={() => router.back()}
        rightAction={
          <Button
            title={editingGuest ? 'Close' : 'Edit Guest'}
            size="sm"
            variant="outline"
            onPress={() => setEditingGuest((v) => !v)}
          />
        }
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        <Card>
          <View style={styles.badges}>
            <Badge label={bMeta.label} bg={bMeta.bg} fg={bMeta.fg} />
            <Badge label={`Escrow: ${sMeta.label}`} bg={sMeta.bg} fg={sMeta.fg} />
          </View>
          <Text style={styles.guestName}>{booking.guestName}</Text>
          <Text style={styles.meta}>
            {booking.guestEmail} • {booking.guestPhone}
          </Text>
          <Text style={styles.meta}>
            {formatFullDate(booking.checkInDate)} → {formatFullDate(booking.checkOutDate)} ({booking.nights}{' '}
            nights) • {booking.adults} adult(s)
          </Text>
          {booking.specialRequests ? (
            <Text style={styles.reqNote}>Guest Note: “{booking.specialRequests}”</Text>
          ) : null}
          {booking.hostNotes ? (
            <Text style={styles.hostNote}>Host Internal Note: {booking.hostNotes}</Text>
          ) : null}

          <Divider />
          <View style={styles.finRow}>
            <Text style={styles.finLabel}>1. Guest Paid (Held in Admin Escrow)</Text>
            <Text style={styles.finVal}>{formatInrFromPaise(booking.grossAmountPaise)}</Text>
          </View>
          <View style={styles.finRow}>
            <Text style={styles.finLabel}>2. Platform Commission Fee</Text>
            <Text style={styles.finVal}>-{formatInrFromPaise(booking.commissionPaise)}</Text>
          </View>
          <View style={styles.finRow}>
            <Text style={styles.finNetLabel}>3. Host Receives (After 8h)</Text>
            <Text style={styles.finNetVal}>{formatInrFromPaise(booking.hostPayablePaise)}</Text>
          </View>
        </Card>

        {editingGuest ? (
          <Card style={styles.editCard}>
            <Text style={styles.sectionTitle}>Edit Custom Guest & Stay Details</Text>
            <InputField label="Guest Name" value={gName} onChangeText={setGName} />
            <View style={styles.btnRow}>
              <View style={{ flex: 1 }}>
                <InputField label="Phone" value={gPhone} onChangeText={setGPhone} />
              </View>
              <View style={{ flex: 1 }}>
                <InputField label="Email" value={gEmail} onChangeText={setGEmail} autoCapitalize="none" />
              </View>
            </View>
            <StayDateRangePicker
              label="Stay Dates (Tap to Edit)"
              checkInDate={gIn}
              checkOutDate={gOut}
              apartment={apt}
              allowBlockedDates
              onChangeRange={(nextIn, nextOut) => {
                setGIn(nextIn);
                setGOut(nextOut);
              }}
            />
            <Stepper label="Adults" value={gAdults} min={1} max={12} onChange={setGAdults} />
            <InputField
              label="Custom Total Amount (INR)"
              value={gAmountInr}
              onChangeText={setGAmountInr}
              keyboardType="number-pad"
            />
            <InputField
              label="Guest Special Request"
              value={gReq}
              onChangeText={setGReq}
              placeholder="e.g., Early check-in at 12 PM"
            />
            <InputField
              label="Internal Host Note"
              value={gHostNotes}
              onChangeText={setGHostNotes}
              placeholder="e.g., VIP repeat guest, extra towels requested"
              error={editError}
            />
            <Button title="Save Custom Edits" variant="gold" onPress={handleSaveGuestEdits} />
          </Card>
        ) : null}

        {booking.status === 'awaiting_host_approval' ? (
          <Card style={styles.reqCard}>
            <Text style={styles.sectionTitle}>Pending Request to Book</Text>
            <Text style={styles.meta}>
              Accepting notifies the guest and opens their payment window.
            </Text>
            <View style={styles.btnRow}>
              <Button
                title="Decline"
                variant="danger"
                onPress={() => {
                  respondToBookingRequest(booking.id, 'decline');
                  setNotice('Booking request declined and inventory released.');
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Accept Request"
                variant="gold"
                onPress={() => {
                  respondToBookingRequest(booking.id, 'accept');
                  setNotice('Request accepted — guest notified to complete payment.');
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Assign Physical Apartment Unit</Text>
          <View style={styles.unitPills}>
            {apt.units.map((u) => {
              const selected = booking.unitId === u.id;
              return (
                <TouchableOpacity
                  key={u.id}
                  onPress={() => {
                    assignUnitToBooking(booking.id, u.id);
                    setNotice(`Assigned physical unit ${u.unitCode}.`);
                  }}
                  style={[styles.unitChip, selected && styles.unitChipActive]}
                >
                  <Text style={[styles.unitText, selected && styles.unitTextActive]}>
                    {u.unitCode}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Card style={styles.reachCard}>
          <Text style={styles.sectionTitle}>Flexible Guest Reach-Out & Reminders</Text>
          <Text style={styles.meta}>
            Send instant messages or arrival/checkout reminders straight to {booking.guestName}:
          </Text>
          <View style={styles.quickReachChips}>
            <TouchableOpacity
              onPress={() => {
                sendHostReachOut(
                  booking.id,
                  `Check-In Guide • ${booking.reference}`,
                  `Hi ${booking.guestName}! Here is your Check-In Guide for ${apt.title}: Address: ${apt.address} | Door Code: ${apt.checkInGuide.accessCode} | Wi-Fi: ${apt.checkInGuide.wifiName} (${apt.checkInGuide.wifiPassword}). Check-in starts ${apt.checkInTime}.`,
                  true
                );
                setNotice('Sent Check-In Guide via chat & guest reminder alert.');
              }}
              style={styles.reachPillGold}
            >
              <Text style={styles.reachPillText}>Send Check-in Guide</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                sendHostReachOut(
                  booking.id,
                  `Arrival Reminder • ${booking.reference}`,
                  `Reminder: Looking forward to welcoming you on ${formatFullDate(booking.checkInDate)} after ${apt.checkInTime}. Reply anytime with your arrival ETA!`,
                  true
                );
                setNotice('Sent arrival reminder to guest.');
              }}
              style={styles.reachPill}
            >
              <Text style={styles.reachPillText}>Arrival Reminder</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                sendHostReachOut(
                  booking.id,
                  `Check-Out Reminder • ${booking.reference}`,
                  `Friendly reminder: Check-out is at ${apt.checkOutTime} on ${formatFullDate(booking.checkOutDate)}. Let us know if you need luggage storage!`,
                  true
                );
                setNotice('Sent check-out reminder to guest.');
              }}
              style={styles.reachPill}
            >
              <Text style={styles.reachPillText}>Checkout Reminder</Text>
            </TouchableOpacity>
          </View>
          <InputField
            label="Custom Reach-Out Note"
            placeholder={`Write a custom update or offer for ${booking.guestName}...`}
            value={customReachMsg}
            onChangeText={setCustomReachMsg}
            multiline
          />
          <View style={styles.btnRow}>
            <Button
              title="Send Custom Alert + Chat"
              variant="gold"
              size="sm"
              onPress={() => {
                if (!customReachMsg.trim()) return;
                sendHostReachOut(
                  booking.id,
                  `Message from ${booking.hostName} • ${booking.reference}`,
                  customReachMsg,
                  true
                );
                setCustomReachMsg('');
                setNotice(`Sent custom message & notification to ${booking.guestName}.`);
              }}
              style={{ flex: 1 }}
            />
            <Button
              title="Open Chat"
              variant="outline"
              size="sm"
              icon="chatbubble-outline"
              onPress={() => {
                const cid = startConversationForBooking(booking.id);
                router.push({ pathname: '/(host)/chat/[id]', params: { id: cid } });
              }}
            />
          </View>
        </Card>

        <Card style={styles.opsCard}>
          <Text style={styles.sectionTitle}>Stay Verification & 8h Escrow Release</Text>
          <Text style={styles.meta}>
            Check-in: {booking.checkInVerifiedAt ? formatDateTime(booking.checkInVerifiedAt) : 'Not verified yet'}
          </Text>
          <Text style={styles.meta}>
            Check-out: {booking.checkOutVerifiedAt ? formatDateTime(booking.checkOutVerifiedAt) : 'Not verified yet'}
          </Text>
          {booking.settlementEligibleAt ? (
            <Text style={styles.eligibleText}>
              8h Settlement Eligible: {formatDateTime(booking.settlementEligibleAt)}
            </Text>
          ) : null}

          <View style={styles.opsBtns}>
            {booking.status === 'confirmed' ? (
              <>
                <Button
                  title="Verify Guest Arrival (Check-In)"
                  variant="primary"
                  onPress={() => {
                    verifyCheckIn(booking.id);
                    setNotice('Guest check-in timestamp verified.');
                  }}
                />
                <Button
                  title="Mark No-Show"
                  variant="outline"
                  onPress={() => {
                    markNoShow(booking.id);
                    setNotice('Booking marked as No-Show.');
                  }}
                />
              </>
            ) : null}

            {booking.status === 'checked_in' ? (
              <Button
                title="Verify Departure (Check-Out & Start 8h Timer)"
                variant="gold"
                onPress={() => {
                  verifyCheckOut(booking.id);
                  setNotice('Check-out verified! 8-hour Admin Escrow countdown started.');
                }}
              />
            ) : null}

            {booking.paymentStatus === 'captured' && booking.settlementStatus !== 'settled' ? (
              <Button
                title={
                  booking.status === 'checked_out'
                    ? `Demo: Advance +8h → Credit Host ${formatInrFromPaise(booking.hostPayablePaise)}`
                    : `Showcase: Fast-Forward Checkout + 8h → Credit Host ${formatInrFromPaise(booking.hostPayablePaise)}`
                }
                variant="gold"
                onPress={() => {
                  advanceDemoSettlementClock8h(booking.id);
                  setNotice(
                    `Admin Escrow released! Credited ${formatInrFromPaise(booking.hostPayablePaise)} (Gross ${formatInrFromPaise(booking.grossAmountPaise)} − Commission ${formatInrFromPaise(booking.commissionPaise)}) to Host Account.`
                  );
                }}
              />
            ) : null}

            {booking.settlementStatus === 'settled' ? (
              <Button
                title="View Settled Payout in Earnings"
                variant="outline"
                onPress={() => router.push('/(host)/earnings')}
              />
            ) : null}
          </View>
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.md, gap: 14 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  guestName: { ...Typography.h2, color: BrandColors.deepNavy },
  meta: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 3 },
  reqNote: {
    ...Typography.caption,
    color: BrandColors.deepNavy,
    marginTop: 8,
    backgroundColor: BrandColors.ivory,
    padding: 8,
    borderRadius: Radii.sm,
  },
  hostNote: {
    ...Typography.caption,
    color: BrandColors.warmGoldDark,
    marginTop: 6,
    backgroundColor: BrandColors.warmGoldSoft,
    padding: 8,
    borderRadius: Radii.sm,
    fontWeight: '600',
  },
  finRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  finLabel: { ...Typography.body, color: SemanticColors.textSecondary },
  finVal: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  finNetLabel: { ...Typography.h3, color: BrandColors.deepNavy, marginTop: 4 },
  finNetVal: { ...Typography.h2, color: SemanticColors.success, marginTop: 4 },
  editCard: { gap: 6, borderColor: BrandColors.warmGold, backgroundColor: '#FFFDF8' },
  reqCard: { gap: 10, borderColor: BrandColors.warmGold },
  reachCard: { gap: 8 },
  quickReachChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  reachPillGold: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.warmGoldSoft,
    borderWidth: 1,
    borderColor: BrandColors.warmGold,
  },
  reachPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: SemanticColors.background,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
  },
  reachPillText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  sectionTitle: { ...Typography.h3, color: BrandColors.deepNavy, marginBottom: 4 },
  btnRow: { flexDirection: 'row', gap: 10 },
  unitPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
    backgroundColor: BrandColors.white,
  },
  unitChipActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  unitText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  unitTextActive: { color: BrandColors.warmGold },
  opsCard: { gap: 4 },
  eligibleText: { ...Typography.caption, color: SemanticColors.info, fontWeight: '700', marginTop: 4 },
  opsBtns: { gap: 8, marginTop: 10 },
});
