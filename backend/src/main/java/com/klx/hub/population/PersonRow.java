package com.klx.hub.population;

import java.time.LocalDate;

/** A read-only row shape for Person. Used by services to avoid full JPA entity surface. */
public record PersonRow(
    long id,
    String klxCode,
    String fullName,
    String emailKlx,
    String email,
    String clientEmail,
    String employeeType,
    String businessUnit,
    String otherBu,
    String role,
    String jobTitle,
    String gender,
    LocalDate bornOn,
    LocalDate entryDate,
    LocalDate internalizationDate,
    LocalDate leaveDate,
    String managerEmail,
    boolean isActive,
    Integer sourceRow
) {
  /** §5.2: active on ref date = isActive AND entry <= ref AND (leave is null or > ref). */
  public boolean isActiveOn(LocalDate ref) {
    if (!isActive) return false;
    if (entryDate != null && entryDate.isAfter(ref)) return false;
    if (leaveDate != null && !leaveDate.isAfter(ref)) return false;
    return true;
  }

  /** §5.6: Category = KLx_Int for K-codes, KLx_Ext for X-codes. */
  public String category() {
    if (klxCode == null) return "";
    return klxCode.startsWith("K") ? "KLx_Int" : (klxCode.startsWith("X") ? "KLx_Ext" : "");
  }
}
