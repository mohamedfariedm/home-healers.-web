import { Document, Page, Text, View, StyleSheet, Font, pdf } from "@react-pdf/renderer";
import type { BookingData } from "@/types/booking";
import { resolveBookingSpecialtyLabel } from "@/lib/resolve-booking-specialty";

// Register Amiri (regular + bold). A single face + fontWeight "bold"/"medium" makes react-pdf throw.
Font.register({
  family: "Amiri",
  fonts: [
    {
      src: "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/amiri/Amiri-Regular.ttf",
      fontWeight: 400,
    },
    {
      src: "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/amiri/Amiri-Bold.ttf",
      fontWeight: 700,
    },
  ],
});

// Avoid hyphenation crashes with Arabic text
Font.registerHyphenationCallback((word) => [word]);

// Styles for the PDF
const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    padding: 20,
    fontFamily: "Amiri",
    textAlign: "right",
    backgroundColor: "#f9fafb",
  },
  header: {
    fontSize: 24,
    fontWeight: 700,
    marginBottom: 15,
    textAlign: "center",
    color: "#143087",
    borderBottom: "1pt solid #e5e7eb",
    paddingBottom: 10,
  },
  subHeader: {
    fontSize: 16,
    fontWeight: 700,
    marginTop: 15,
    marginBottom: 10,
    color: "#1e40af",
  },
  text: {
    fontSize: 12,
    marginBottom: 6,
    color: "#374151",
  },
  bold: {
    fontWeight: 700,
  },
  section: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    border: "1pt solid #e5e7eb",
    textAlign: "right",
  },
  row: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  label: {
    fontSize: 12,
    color: "#6b7280",
    width: "40%",
    textAlign: "right",
  },
  value: {
    fontSize: 12,
    fontWeight: 400,
    color: "#111827",
    width: "60%",
    textAlign: "right",
  },
  divider: {
    borderBottom: "1pt solid #e5e7eb",
    marginVertical: 10,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    fontSize: 10,
    textAlign: "center",
    color: "#6b7280",
    borderTop: "1pt solid #e5e7eb",
    paddingTop: 10,
  },
});

interface Step6Props {
  bookingData: BookingData;
  reservationId?: number | null;
}

// PDF Document Component
const ReceiptDocument = ({ bookingData, reservationId }: Step6Props) => {
  const pricing = bookingData.pricing;
  const dates = bookingData.selectedDates ?? [];
  const specialtyLabel = resolveBookingSpecialtyLabel(
    bookingData,
    "ar",
    "غير محدد",
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.header}>إيصال الحجز - هوم هيلرز</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.value}>HH-{reservationId || Date.now()}</Text>
            <Text style={styles.label}>رقم الحجز:</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>{new Date().toLocaleDateString("ar-SA")}</Text>
            <Text style={styles.label}>التاريخ:</Text>
          </View>
        </View>

        <Text style={styles.subHeader}>تفاصيل الحجز</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.value}>
              {bookingData.selectedPatients?.map((p) => p.name).join(", ") || "غير محدد"}
            </Text>
            <Text style={styles.label}>اسم المريض:</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>{specialtyLabel}</Text>
            <Text style={styles.label}>التخصص:</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>{bookingData.healthInfo?.painLocation || "غير محدد"}</Text>
            <Text style={styles.label}>المشكلة الصحية:</Text>
          </View>
          {bookingData.selectedPackage && (
            <View style={styles.row}>
              <Text style={styles.value}>{bookingData.selectedPackage.name || "غير محدد"}</Text>
              <Text style={styles.label}>الباقة المختارة:</Text>
            </View>
          )}
        </View>

        <Text style={styles.subHeader}>الموقع والمواعيد</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.value}>{bookingData.selectedLocation?.title || "غير محدد"}</Text>
            <Text style={styles.label}>موقع الزيارة:</Text>
          </View>
          <Text style={[styles.text, { paddingHorizontal: 10 }]}>
            {bookingData.selectedLocation?.address || "غير محدد"}
          </Text>
          <View style={styles.divider} />
          <Text style={[styles.text, { paddingHorizontal: 10 }]}>المواعيد المحجوزة:</Text>
          {dates.length > 0 ? (
            dates.map((dateTime, index) => (
              <Text key={index} style={[styles.text, { paddingHorizontal: 10 }]}>
                {dateTime.date} - {dateTime.time}
              </Text>
            ))
          ) : (
            <Text style={[styles.text, { paddingHorizontal: 10 }]}>غير محدد</Text>
          )}
        </View>

        <Text style={styles.subHeader}>ملخص الدفع</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.value}>{pricing?.subTotal ?? 0} ريال</Text>
            <Text style={styles.label}>المبلغ الأساسي:</Text>
          </View>
          {(pricing?.tax ?? 0) > 0 && (
            <View style={styles.row}>
              <Text style={styles.value}>{pricing?.tax} ريال</Text>
              <Text style={styles.label}>رسوم الجنسية (15%):</Text>
            </View>
          )}
          {(pricing?.fees ?? 0) > 0 && (
            <View style={styles.row}>
              <Text style={styles.value}>{pricing?.fees} ريال</Text>
              <Text style={styles.label}>رسوم مزود الدفع:</Text>
            </View>
          )}
          {(pricing?.couponDiscount ?? 0) > 0 && (
            <View style={styles.row}>
              <Text style={[styles.value, { color: "#16a34a" }]}>
                -{pricing?.couponDiscount} ريال
              </Text>
              <Text style={styles.label}>خصم الكوبون:</Text>
            </View>
          )}
          {(pricing?.discount ?? 0) > 0 && (
            <View style={styles.row}>
              <Text style={[styles.value, { color: "#16a34a" }]}>
                -{pricing?.discount} ريال
              </Text>
              <Text style={styles.label}>الخصم:</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={[styles.value, styles.bold, { color: "#143087" }]}>
              {pricing?.total ?? 0} ريال
            </Text>
            <Text style={[styles.label, styles.bold]}>المبلغ الإجمالي:</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>
              {bookingData.paymentMethod === "cash"
                ? "نقداً"
                : bookingData.paymentMethod === "telr"
                ? "Telr Payment"
                : bookingData.paymentMethod === "wallet"
                ? "المحفظة"
                : "غير محدد"}
            </Text>
            <Text style={styles.label}>طريقة الدفع:</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          فريق هوم هيلرز - support@homehealers.com | للتواصل: +966 50 000 0000
        </Text>
      </Page>
    </Document>
  );
};

/** Loaded on demand (the PDF engine is ~500 kB) only when the user taps "download receipt". */
export async function buildReceiptBlob(props: Step6Props): Promise<Blob> {
  return pdf(<ReceiptDocument {...props} />).toBlob();
}
