import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Button,
  Card,
  DemoBanner,
  InputField,
  ScreenWrapper,
  StatusBanner,
  Stepper,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import { formatInrFromPaise, getNightlyRateForDatePaise } from '../../../src/utils/format';

const MONTHS = [
  { key: '2026-12', label: 'December 2026', days: 31 },
  { key: '2027-01', label: 'January 2027', days: 31 },
];

export default function HostCalendarScreen() {
  const {
    apartments,
    currentUser,
    updateCalendarDay,
    updateApartmentRates,
    logout,
  } = useAppState();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myListings = apartments.filter((a) => a.hostId === hostId);
  const [selectedAptId, setSelectedAptId] = useState(myListings[0]?.id || apartments[0].id);
  const apt = myListings.find((a) => a.id === selectedAptId) || myListings[0] || apartments[0];

  const [monthIdx, setMonthIdx] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dayBlocked, setDayBlocked] = useState(false);
  const [dayPriceInr, setDayPriceInr] = useState('');
  const [dayNote, setDayNote] = useState('');

  const [nightlyInr, setNightlyInr] = useState(String(Math.round(apt.nightlyRatePaise / 100)));
  const [weekendInr, setWeekendInr] = useState(String(Math.round(apt.weekendRatePaise / 100)));
  const [cleaningInr, setCleaningInr] = useState(String(Math.round(apt.cleaningFeePaise / 100)));
  const [depositInr, setDepositInr] = useState(String(Math.round(apt.securityDepositPaise / 100)));
  const [longStayPct, setLongStayPct] = useState(apt.longStayDiscountPct);
  const [minNights, setMinNights] = useState(apt.minNights);
  const [maxNights, setMaxNights] = useState(apt.maxNights);
  const [instantBook, setInstantBook] = useState(apt.instantBook);
  const [checkInTime, setCheckInTime] = useState(apt.checkInTime);
  const [checkOutTime, setCheckOutTime] = useState(apt.checkOutTime);
  const [savedFlag, setSavedFlag] = useState(false);
  const [calNotice, setCalNotice] = useState<string | undefined>();

  useEffect(() => {
    setNightlyInr(String(Math.round(apt.nightlyRatePaise / 100)));
    setWeekendInr(String(Math.round(apt.weekendRatePaise / 100)));
    setCleaningInr(String(Math.round(apt.cleaningFeePaise / 100)));
    setDepositInr(String(Math.round(apt.securityDepositPaise / 100)));
    setLongStayPct(apt.longStayDiscountPct);
    setMinNights(apt.minNights);
    setMaxNights(apt.maxNights);
    setInstantBook(apt.instantBook);
    setCheckInTime(apt.checkInTime);
    setCheckOutTime(apt.checkOutTime);
    setSavedFlag(false);
    setSelectedDate(null);
  }, [
    apt.id,
    apt.nightlyRatePaise,
    apt.weekendRatePaise,
    apt.cleaningFeePaise,
    apt.securityDepositPaise,
    apt.longStayDiscountPct,
    apt.minNights,
    apt.maxNights,
    apt.instantBook,
    apt.checkInTime,
    apt.checkOutTime,
  ]);

  const month = MONTHS[monthIdx];
  const monthDays = useMemo(
    () =>
      Array.from({ length: month.days }, (_, idx) => `${month.key}-${String(idx + 1).padStart(2, '0')}`),
    [month]
  );

  const selectListing = (id: string) => {
    setSelectedAptId(id);
    setCalNotice(undefined);
    setSavedFlag(false);
    setSelectedDate(null);
  };

  const handleOpenDay = (date: string) => {
    const ov = apt.calendarOverrides[date];
    setSelectedDate(date);
    setDayBlocked(ov?.status === 'blocked');
    setDayPriceInr(ov?.customNightlyPaise ? String(Math.round(ov.customNightlyPaise / 100)) : '');
    setDayNote(ov?.note || '');
  };

  const handleSaveDayOverride = () => {
    if (!selectedDate) return;
    const parsedPrice = Number(dayPriceInr);
    updateCalendarDay(apt.id, selectedDate, {
      status: dayBlocked ? 'blocked' : 'available',
      customNightlyPaise: parsedPrice > 0 ? parsedPrice * 100 : undefined,
      note: dayNote.trim() || undefined,
    });
    setCalNotice(
      dayBlocked
        ? `Blocked ${selectedDate}${dayNote.trim() ? ` (${dayNote.trim()})` : ''}.`
        : parsedPrice > 0
        ? `Set custom rate ₹${parsedPrice}/night for ${selectedDate}.`
        : `Updated ${selectedDate} availability.`
    );
    setSelectedDate(null);
  };

  return (
    <ScreenWrapper padded={false} keyboardAvoid>
      <DemoBanner
        roleLabel="HOST CALENDAR & PRICING"
        onSwitchRole={() => {
          logout();
          router.replace('/(auth)/welcome');
        }}
      />
      <AppHeader
        title="Calendar & Dynamic Pricing"
        subtitle="Custom per-date rates, blocks, discounts & rules"
      />

      <View style={styles.wrap}>
        {calNotice ? (
          <StatusBanner tone="info" message={calNotice} onDismiss={() => setCalNotice(undefined)} />
        ) : null}

        <View style={styles.aptPills}>
          {myListings.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => selectListing(item.id)}
              style={[styles.pill, item.id === apt.id && styles.pillActive]}
            >
              <Text style={[styles.pillText, item.id === apt.id && styles.pillTextActive]}>
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Card>
          <View style={styles.monthHeader}>
            <Text style={styles.cardTitle}>{month.label}</Text>
            <View style={styles.monthSwitch}>
              {MONTHS.map((m, idx) => (
                <TouchableOpacity
                  key={m.key}
                  onPress={() => {
                    setMonthIdx(idx);
                    setSelectedDate(null);
                  }}
                  style={[styles.monthBtn, monthIdx === idx && styles.monthBtnActive]}
                >
                  <Text style={[styles.monthBtnText, monthIdx === idx && styles.monthBtnTextActive]}>
                    {m.label.split(' ')[0].slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.legendRow}>
            <Text style={styles.legend}>■ Available</Text>
            <Text style={[styles.legend, { color: BrandColors.warmGoldDark }]}>■ Custom Rate</Text>
            <Text style={[styles.legend, { color: SemanticColors.info }]}>■ Booked</Text>
            <Text style={[styles.legend, { color: SemanticColors.danger }]}>■ Blocked</Text>
          </View>

          <View style={styles.grid}>
            {monthDays.map((date) => {
              const ov = apt.calendarOverrides[date];
              const status = ov?.status || 'available';
              const hasCustom = Boolean(ov?.customNightlyPaise && ov.customNightlyPaise > 0);
              const isSelected = selectedDate === date;
              const effectiveRatePaise = getNightlyRateForDatePaise(apt, date);

              const bg =
                status === 'booked'
                  ? SemanticColors.infoSoft
                  : status === 'blocked'
                  ? SemanticColors.dangerSoft
                  : hasCustom
                  ? BrandColors.warmGoldSoft
                  : BrandColors.ivory;
              const border = isSelected
                ? BrandColors.deepNavy
                : status === 'booked'
                ? SemanticColors.info
                : status === 'blocked'
                ? SemanticColors.danger
                : hasCustom
                ? BrandColors.warmGold
                : SemanticColors.borderStrong;

              return (
                <TouchableOpacity
                  key={date}
                  disabled={status === 'booked'}
                  onPress={() => handleOpenDay(date)}
                  style={[
                    styles.dayCell,
                    { backgroundColor: bg, borderColor: border },
                    isSelected && { borderWidth: 2 },
                  ]}
                >
                  <Text style={styles.dayNum}>{date.slice(-2)}</Text>
                  <Text style={styles.dayStatus} numberOfLines={1}>
                    {status === 'booked'
                      ? 'BKD'
                      : status === 'blocked'
                      ? 'BLK'
                      : formatInrFromPaise(effectiveRatePaise)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {selectedDate ? (
          <Card style={styles.dayEditorCard}>
            <View style={styles.monthHeader}>
              <Text style={styles.cardTitle}>Customize Date: {selectedDate}</Text>
              <TouchableOpacity onPress={() => setSelectedDate(null)}>
                <Text style={styles.clearText}>Close</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Block this date from guests</Text>
              <Switch
                value={dayBlocked}
                onValueChange={setDayBlocked}
                trackColor={{ false: '#CBD5E1', true: SemanticColors.danger }}
                thumbColor={BrandColors.deepNavy}
              />
            </View>
            {!dayBlocked ? (
              <InputField
                label="Custom Nightly Price (₹) — leave blank for default"
                placeholder={String(Math.round(apt.nightlyRatePaise / 100))}
                value={dayPriceInr}
                onChangeText={setDayPriceInr}
                keyboardType="number-pad"
              />
            ) : null}
            <InputField
              label="Calendar Note / Reason (optional)"
              placeholder="e.g., Holiday Peak Rate or AC Servicing"
              value={dayNote}
              onChangeText={setDayNote}
            />
            <View style={styles.row}>
              <Button
                title="Reset Day"
                variant="outline"
                size="sm"
                onPress={() => {
                  updateCalendarDay(apt.id, selectedDate, { status: 'available' });
                  setCalNotice(`Reset ${selectedDate} to default listing rate & availability.`);
                  setSelectedDate(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Apply to Date"
                variant="gold"
                size="sm"
                onPress={handleSaveDayOverride}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.cardTitle}>Default Rates, Discounts & Stay Rules</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Base Nightly (₹)"
                value={nightlyInr}
                onChangeText={(txt) => {
                  setNightlyInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Weekend Rate (₹)"
                value={weekendInr}
                onChangeText={(txt) => {
                  setWeekendInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Cleaning Fee (₹)"
                value={cleaningInr}
                onChangeText={(txt) => {
                  setCleaningInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Security Deposit (₹)"
                value={depositInr}
                onChangeText={(txt) => {
                  setDepositInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Check-in Time"
                value={checkInTime}
                onChangeText={(txt) => {
                  setCheckInTime(txt);
                  setSavedFlag(false);
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Check-out Time"
                value={checkOutTime}
                onChangeText={(txt) => {
                  setCheckOutTime(txt);
                  setSavedFlag(false);
                }}
              />
            </View>
          </View>
          <Stepper
            label="Long-Stay 7+ Night Discount (%)"
            value={longStayPct}
            min={0}
            max={40}
            onChange={(v) => {
              setLongStayPct(v);
              setSavedFlag(false);
            }}
          />
          <Stepper
            label="Minimum Stay (nights)"
            value={minNights}
            min={1}
            max={14}
            onChange={(v) => {
              setMinNights(v);
              setSavedFlag(false);
            }}
          />
          <Stepper
            label="Maximum Stay (nights)"
            value={maxNights}
            min={1}
            max={90}
            onChange={(v) => {
              setMaxNights(v);
              setSavedFlag(false);
            }}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Instant Book Enabled</Text>
            <Switch
              value={instantBook}
              onValueChange={(v) => {
                setInstantBook(v);
                setSavedFlag(false);
              }}
              trackColor={{ false: '#CBD5E1', true: BrandColors.warmGold }}
              thumbColor={BrandColors.deepNavy}
            />
          </View>
          <Button
            title={savedFlag ? '✓ Pricing & Rules Saved' : 'Save Pricing & Rules'}
            variant="gold"
            onPress={() => {
              updateApartmentRates(
                apt.id,
                Math.max(500, Number(nightlyInr) || 4000) * 100,
                Math.max(500, Number(weekendInr) || 4600) * 100,
                Math.max(0, Number(cleaningInr) || 0) * 100,
                minNights,
                {
                  securityDepositPaise: Math.max(0, Number(depositInr) || 0) * 100,
                  longStayDiscountPct: longStayPct,
                  maxNights: Math.max(minNights, maxNights),
                  instantBook,
                  checkInTime: checkInTime.trim() || '14:00',
                  checkOutTime: checkOutTime.trim() || '11:00',
                }
              );
              setSavedFlag(true);
              setCalNotice(`Saved rates & stay rules for ${apt.title}.`);
            }}
          />
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 14 },
  aptPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
  },
  pillActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  pillText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  pillTextActive: { color: BrandColors.white },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  monthSwitch: { flexDirection: 'row', gap: 6 },
  monthBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
  },
  monthBtnActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  monthBtnText: { fontSize: 11, fontWeight: '700', color: BrandColors.deepNavy },
  monthBtnTextActive: { color: BrandColors.warmGold },
  cardTitle: { ...Typography.h3, color: BrandColors.deepNavy },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  legend: { fontSize: 11, color: SemanticColors.textSecondary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dayCell: {
    width: '18.3%',
    paddingVertical: 8,
    paddingHorizontal: 3,
    borderRadius: Radii.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  dayNum: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  dayStatus: { fontSize: 9, fontWeight: '700', color: SemanticColors.textSecondary, marginTop: 2 },
  dayEditorCard: { borderColor: BrandColors.warmGold, backgroundColor: '#FFFDF8', gap: 6 },
  clearText: { ...Typography.caption, color: BrandColors.warmGoldDark, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchLabel: { ...Typography.bodySemi, color: BrandColors.deepNavy, flex: 1 },
  row: { flexDirection: 'row', gap: 10 },
});
