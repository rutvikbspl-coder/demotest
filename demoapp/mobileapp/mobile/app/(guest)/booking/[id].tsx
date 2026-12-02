import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import {
  formatFullDate,
  formatInrFromPaise,
  getBookingStatusMeta,
  getPaymentStatusMeta,
  isValidIsoDateRange,
} from '../../../src/utils/format';

export default function GuestBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    appMode,
    bookings,
    apartments,
    requestGuestBookingChange,
    getCancelRefundPreviewPaise,
    cancelGuestBooking,
    submitGuestReview,
    startConversationForBooking,
    respondToBookingRequest,
    verifyCheckIn,
    verifyCheckOut,
  } = useAppState();

  const booking = bookings.find((b) => b.id === id);
  const apt = apartments.find((a) => a.id === booking?.apartmentId);

  const [editingDates, setEditingDates] = useState(false);
  const [newIn, setNewIn] = useState(booking?.checkInDate || '');
  const [newOut, setNewOut] = useState(booking?.checkOutDate || '');
  const [dateError, setDateError] = useState<string | undefined>();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  useEffect(() => {
    if (booking) {
      setNewIn(booking.checkInDate);
      setNewOut(booking.checkOutDate);
      setDateError(undefined);
      setConfirmCancel(false);
    }
  }, [booking?.id]);

  if (!booking || !apt) {
    return (
      <ScreenWrapper>
        <AppHeader title="Booking Details" onBack={() => router.back()} />
        <Text style={{ padding: 20 }}>Booking not found.</Text>
      </ScreenWrapper>
    );
  }

  const bMeta = getBookingStatusMeta(booking.status);
  const pMeta = getPaymentStatusMeta(booking.paymentStatus);
  const guideUnlocked = ['confirmed', 'checked_in', 'checked_out', 'completed'].includes(
    booking.status
  );
  const canPayNow = booking.status === 'awaiting_payment';
  const canModifyOrCancel = ['awaiting_host_approval', 'awaiting_payment', 'confirmed'].includes(
    booking.status
  );
  const canReview =
    ['checked_out', 'completed'].includes(booking.status) && !booking.reviewed;
  const refundPreviewPaise = getCancelRefundPreviewPaise(booking.id);

  return (
    <ScreenWrapper keyboardAvoid>
      <DemoBanner roleLabel="BOOKING DETAIL" note="Interactive status, check-in guide & review" />
      <AppHeader
        title={booking.reference}
        subtitle={booking.apartmentTitle}
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        <Card>
          <View style={styles.badges}>
            <Badge label={bMeta.label} bg={bMeta.bg} fg={bMeta.fg} />
            <Badge label={`Payment: ${pMeta.label}`} bg={pMeta.bg} fg={pMeta.fg} />
          </View>
          <TouchableOpacity
            onPress={() =>
              router.push({ pathname: '/(guest)/listing/[id]', params: { id: apt.id } })
            }
          >
            <Text style={styles.aptTitle}>{booking.apartmentTitle} →</Text>
          </TouchableOpacity>
          <Text style={styles.sub}>
            {formatFullDate(booking.checkInDate)} → {formatFullDate(booking.checkOutDate)} ({booking.nights}{' '}
            nights)
          </Text>
          <Text style={styles.sub}>
            Guests: {booking.adults} adults{booking.children > 0 ? `, ${booking.children} children` : ''} • Unit:{' '}
            {booking.unitCode || 'Assigned prior to check-in'}
          </Text>
          <Divider />
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Total Paid / Quoted</Text>
            <Text style={styles.priceVal}>{formatInrFromPaise(booking.grossAmountPaise)}</Text>
          </View>
          {booking.refundAmountPaise > 0 ? (
            <View style={styles.refundBox}>
              <Text style={styles.refundText}>
                Refund ({booking.refundStatus}): {formatInrFromPaise(booking.refundAmountPaise)}
              </Text>
            </View>
          ) : null}
        </Card>

        {canPayNow ? (
          <Button
            title="Complete Payment via Razorpay Demo"
            variant="gold"
            icon="card-outline"
            onPress={() =>
              router.push({ pathname: '/(guest)/payment/[bookingId]', params: { bookingId: booking.id } })
            }
          />
        ) : null}

        {appMode === 'demo' &&
        ['awaiting_host_approval', 'confirmed', 'checked_in'].includes(booking.status) ? (
          <Card style={styles.simBox}>
            <Text style={styles.simTitle}>Demo Stay Lifecycle Simulator</Text>
            <Text style={styles.simSub}>
              Advance this booking without switching roles to test every Guest feature:
            </Text>
            {booking.status === 'awaiting_host_approval' ? (
              <Button
                title="Demo: Simulate Host Approval → Pay Now"
                variant="gold"
                size="sm"
                onPress={() => {
                  respondToBookingRequest(booking.id, 'accept');
                  setNotice('Host approval simulated! You can now complete payment.');
                }}
              />
            ) : null}
            {booking.status === 'confirmed' ? (
              <Button
                title="Demo: Simulate Arrival (Check-In)"
                variant="outline"
                size="sm"
                onPress={() => {
                  verifyCheckIn(booking.id);
                  setNotice('Check-in simulated! Stay is now Current / Checked In.');
                }}
              />
            ) : null}
            {booking.status === 'checked_in' ? (
              <Button
                title="Demo: Simulate Check-Out (Unlock Review)"
                variant="gold"
                size="sm"
                onPress={() => {
                  verifyCheckOut(booking.id);
                  setNotice('Check-out simulated! You can now submit a stay review below.');
                }}
              />
            ) : null}
          </Card>
        ) : null}

        {guideUnlocked ? (
          <Card style={styles.guideCard}>
            <View style={styles.guideHeader}>
              <Ionicons name="key-outline" size={20} color={BrandColors.warmGold} />
              <Text style={styles.guideTitle}>Verified Check-in Guide</Text>
            </View>
            <Text style={styles.guideLine}>Address: {apt.address}</Text>
            <Text style={styles.guideLine}>Door Access Code: {apt.checkInGuide.accessCode}</Text>
            <Text style={styles.guideLine}>
              Wi-Fi: {apt.checkInGuide.wifiName} / {apt.checkInGuide.wifiPassword}
            </Text>
            <Text style={styles.guideLine}>Arrival Notes: {apt.checkInGuide.arrivalNotes}</Text>
          </Card>
        ) : null}

        <View style={styles.actionGrid}>
          <Button
            title="Message Host"
            variant="outline"
            icon="chatbubble-outline"
            onPress={() => {
              const cid = startConversationForBooking(booking.id);
              router.push({ pathname: '/(guest)/chat/[id]', params: { id: cid } });
            }}
            style={styles.halfBtn}
          />
          <Button
            title="Payment Receipt"
            variant="outline"
            icon="receipt-outline"
            onPress={() => router.push('/(guest)/payments')}
            style={styles.halfBtn}
          />
        </View>

        {canModifyOrCancel ? (
          <Card style={styles.manageCard}>
            <Text style={styles.cardHeading}>Modify or Cancel Booking</Text>
            {editingDates ? (
              <View>
                <StayDateRangePicker
                  label="Select New Stay Dates"
                  checkInDate={newIn}
                  checkOutDate={newOut}
                  apartment={apt}
                  onChangeRange={(nextIn, nextOut) => {
                    setNewIn(nextIn);
                    setNewOut(nextOut);
                    setDateError(undefined);
                  }}
                />
                {dateError ? <Text style={{ color: SemanticColors.danger, marginBottom: 8, fontSize: 12 }}>{dateError}</Text> : null}
                <View style={styles.actionGrid}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setEditingDates(false);
                      setDateError(undefined);
                    }}
                    style={styles.halfBtn}
                  />
                  <Button
                    title="Save Date Change"
                    size="sm"
                    onPress={() => {
                      if (!isValidIsoDateRange(newIn, newOut)) {
                        setDateError('Enter valid YYYY-MM-DD dates with Check-out after Check-in.');
                        return;
                      }
                      setDateError(undefined);
                      requestGuestBookingChange(booking.id, newIn.trim(), newOut.trim(), booking.adults);
                      setEditingDates(false);
                      setNotice('Stay dates & quote updated.');
                    }}
                    style={styles.halfBtn}
                  />
                </View>
              </View>
            ) : confirmCancel ? (
              <View style={styles.cancelConfirmBox}>
                <Text style={styles.cancelConfirmTitle}>Confirm Cancellation?</Text>
                <Text style={styles.cancelConfirmSub}>
                  {booking.paymentStatus === 'captured'
                    ? `Under the ${booking.cancellationPolicySnapshot} policy, your automatic refund is ${formatInrFromPaise(refundPreviewPaise)}.`
                    : 'No payment was captured yet. Your inventory hold will be released immediately.'}
                </Text>
                <View style={styles.actionGrid}>
                  <Button
                    title="Keep Stay"
                    variant="outline"
                    size="sm"
                    onPress={() => setConfirmCancel(false)}
                    style={styles.halfBtn}
                  />
                  <Button
                    title="Confirm Cancel"
                    variant="danger"
                    size="sm"
                    onPress={() => {
                      cancelGuestBooking(booking.id);
                      setConfirmCancel(false);
                      setNotice(
                        refundPreviewPaise > 0
                          ? `Booking cancelled. Refund of ${formatInrFromPaise(refundPreviewPaise)} processed.`
                          : 'Booking cancelled.'
                      );
                    }}
                    style={styles.halfBtn}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.actionGrid}>
                <Button
                  title="Change Dates"
                  variant="outline"
                  size="sm"
                  onPress={() => setEditingDates(true)}
                  style={styles.halfBtn}
                />
                <Button
                  title="Cancel Booking"
                  variant="danger"
                  size="sm"
                  onPress={() => setConfirmCancel(true)}
                  style={styles.halfBtn}
                />
              </View>
            )}
            <Text style={styles.policyNote}>
              Cancellation snapshot: {booking.cancellationPolicySnapshot} policy. Eligible refunds
              compute automatically on cancel.
            </Text>
          </Card>
        ) : null}

        {canReview ? (
          <Card>
            <Text style={styles.cardHeading}>Rate Your Completed Stay</Text>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setRating(n)}>
                  <Ionicons
                    name={n <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={BrandColors.warmGold}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <InputField
              label="Share your review"
              placeholder="How was the apartment, Wi-Fi, and check-in?"
              value={reviewComment}
              onChangeText={(txt) => {
                setReviewComment(txt);
                setReviewError(undefined);
              }}
              error={reviewError}
              multiline
            />
            <Button
              title="Submit Review"
              variant="gold"
              onPress={() => {
                if (!reviewComment.trim()) {
                  setReviewError('Please write a short comment before submitting.');
                  return;
                }
                submitGuestReview(booking.id, rating, reviewComment);
                setNotice('Thank you! Your review has been published to the listing.');
              }}
            />
          </Card>
        ) : booking.reviewed ? (
          <Card>
            <Text style={styles.reviewedNote}>✓ Thank you! Your review has been published.</Text>
          </Card>
        ) : null}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.md, gap: Spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  aptTitle: { ...Typography.h2, color: BrandColors.deepNavy },
  sub: { ...Typography.body, color: SemanticColors.textSecondary, marginTop: 3 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { ...Typography.bodyMedium, color: SemanticColors.textSecondary },
  priceVal: { ...Typography.h2, color: BrandColors.deepNavy },
  refundBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: Radii.sm,
    backgroundColor: SemanticColors.infoSoft,
  },
  refundText: { ...Typography.caption, color: SemanticColors.info, fontWeight: '700' },
  guideCard: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy, gap: 6 },
  guideHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  guideTitle: { ...Typography.h3, color: BrandColors.warmGold },
  guideLine: { ...Typography.body, color: BrandColors.ivory },
  actionGrid: { flexDirection: 'row', gap: 10 },
  halfBtn: { flex: 1 },
  manageCard: { gap: 10 },
  cancelConfirmBox: {
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: SemanticColors.dangerSoft,
    gap: 8,
  },
  cancelConfirmTitle: { ...Typography.h3, color: SemanticColors.danger },
  cancelConfirmSub: { ...Typography.caption, color: BrandColors.charcoal, lineHeight: 18 },
  cardHeading: { ...Typography.h3, color: BrandColors.deepNavy, marginBottom: 4 },
  policyNote: { ...Typography.caption, color: SemanticColors.textSecondary },
  simBox: {
    backgroundColor: '#EEF2F8',
    borderColor: SemanticColors.borderStrong,
    gap: 8,
  },
  simTitle: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  simSub: { ...Typography.caption, color: SemanticColors.textSecondary },
  starRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  reviewedNote: { ...Typography.bodySemi, color: SemanticColors.success },
});
