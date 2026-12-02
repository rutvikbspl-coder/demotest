import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  InputField,
  ScreenWrapper,
  StatusBanner,
} from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

export default function HostUnitsScreen() {
  const { apartments, bookings, currentUser, toggleUnitStatus, addUnitToApartment } = useAppState();
  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myListings = apartments.filter((a) => a.hostId === hostId);

  const [addingForAptId, setAddingForAptId] = useState<string | null>(null);
  const [unitCode, setUnitCode] = useState('');
  const [floor, setFloor] = useState('2nd Floor');
  const [notice, setNotice] = useState<string | undefined>();

  return (
    <ScreenWrapper padded={false} keyboardAvoid>
      <DemoBanner roleLabel="UNIT MAPPING" note="Host -> Property -> Physical Units -> Bookings" />
      <AppHeader
        title="Apartment Units"
        subtitle="Physical unit inventory & reservation mapping"
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        {myListings.map((apt) => (
          <Card key={apt.id} style={styles.propCard}>
            <View style={styles.propHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.propTitle}>{apt.title}</Text>
                <Text style={styles.propSub}>
                  {apt.buildingName} • {apt.unitCategoryLabel}
                </Text>
              </View>
              <Button
                title={addingForAptId === apt.id ? 'Close' : '+ Add Unit'}
                size="sm"
                variant="outline"
                onPress={() => {
                  setAddingForAptId(addingForAptId === apt.id ? null : apt.id);
                  setUnitCode(`${apt.buildingName.split(' ')[0]} • ${100 + apt.units.length + 1}`);
                }}
              />
            </View>

            {addingForAptId === apt.id ? (
              <View style={styles.addBox}>
                <InputField label="Unit Code" value={unitCode} onChangeText={setUnitCode} />
                <InputField label="Floor" value={floor} onChangeText={setFloor} />
                <Button
                  title="Save New Unit"
                  size="sm"
                  variant="gold"
                  onPress={() => {
                    if (!unitCode.trim()) return;
                    addUnitToApartment(apt.id, unitCode, floor);
                    setNotice(`Added unit "${unitCode.trim()}" to ${apt.title}.`);
                    setAddingForAptId(null);
                  }}
                />
              </View>
            ) : null}

            <View style={styles.unitList}>
              {apt.units.map((u) => {
                const mappedBookings = bookings.filter((b) => b.unitId === u.id);
                return (
                  <View key={u.id} style={styles.unitBox}>
                    <View style={styles.unitTop}>
                      <Text style={styles.unitCode}>{u.unitCode}</Text>
                      <Badge
                        label={u.status === 'active' ? 'Active' : 'Maintenance'}
                        bg={
                          u.status === 'active'
                            ? SemanticColors.successSoft
                            : SemanticColors.warningSoft
                        }
                        fg={
                          u.status === 'active'
                            ? SemanticColors.success
                            : SemanticColors.warning
                        }
                      />
                    </View>
                    <Text style={styles.unitMeta}>
                      {u.floor} • {mappedBookings.length} linked booking(s)
                    </Text>
                    {mappedBookings.slice(0, 2).map((b) => (
                      <Text key={b.id} style={styles.bookingLine}>
                        • {b.reference} ({b.guestName}) — {b.status.replace(/_/g, ' ')}
                      </Text>
                    ))}
                    <Button
                      title={u.status === 'active' ? 'Set Maintenance' : 'Activate Unit'}
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        toggleUnitStatus(apt.id, u.id);
                        setNotice(
                          `Unit "${u.unitCode}" marked ${u.status === 'active' ? 'Maintenance' : 'Active'}.`
                        );
                      }}
                      style={{ marginTop: 8 }}
                    />
                  </View>
                );
              })}
            </View>
          </Card>
        ))}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 14 },
  propCard: { gap: 6 },
  propHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  propTitle: { ...Typography.h2, color: BrandColors.deepNavy },
  propSub: { ...Typography.caption, color: SemanticColors.textSecondary, marginBottom: 6 },
  addBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: BrandColors.ivory,
    borderWidth: 1,
    borderColor: BrandColors.warmGold,
    marginBottom: 8,
  },
  unitList: { gap: 10 },
  unitBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: SemanticColors.background,
    borderWidth: 1,
    borderColor: SemanticColors.border,
  },
  unitTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unitCode: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  unitMeta: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 3 },
  bookingLine: { ...Typography.caption, color: BrandColors.charcoal, marginTop: 4 },
});

