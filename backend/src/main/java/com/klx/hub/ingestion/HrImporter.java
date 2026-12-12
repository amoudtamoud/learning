package com.klx.hub.ingestion;

import com.klx.hub.population.PersonRepository;
import com.klx.hub.population.PersonRow;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.*;

/**
 * Imports the <code>KLx360_Employee…xlsx</code> workbook into <code>person</code>.
 * §4 HR findings — enforces: Email KLx unique + filled, single K/X code per person,
 * blank BU = Unresolved (keep Other BU separate).
 */
@Service
public class HrImporter {

  private final PersonRepository persons;
  private final Diagnostics diag;

  public HrImporter(PersonRepository persons, Diagnostics diag) {
    this.persons = persons;
    this.diag = diag;
  }

  public int importFile(Path hrXlsx) throws IOException {
    try (XlsxReader rdr = new XlsxReader(hrXlsx)) {
      Sheet s = rdr.sheet(0);
      Map<String,Integer> idx = headerIndex(s);
      int imported = 0;
      for (int r = 1; r <= s.getLastRowNum(); r++) {
        Row row = s.getRow(r);
        if (row == null) continue;
        String emailKlx = norm(cell(row, idx, "Email K Lx", rdr));
        if (emailKlx.isEmpty()) {
          diag.warn("hr.missing.email_klx", "Row has no Email K Lx", hrXlsx.getFileName().toString(), r+1, null);
          continue;
        }
        String internal = norm(cell(row, idx, "Internal KLx", rdr));
        String external = norm(cell(row, idx, "External KLx", rdr));
        if (!internal.isEmpty() && !external.isEmpty()) {
          diag.warn("hr.both_codes", "Person has both Internal and External KLx; preferring Internal",
              hrXlsx.getFileName().toString(), r+1, Map.of("int", internal, "ext", external));
        }
        String code = !internal.isEmpty() ? internal : external;
        if (code.isEmpty()) {
          diag.warn("hr.missing.code", "Row has no KLx code", hrXlsx.getFileName().toString(), r+1, null);
          continue;
        }
        String bu     = norm(cell(row, idx, "Business Unit", rdr));
        String otherBu= norm(cell(row, idx, "Other BU", rdr));
        boolean isActive = Boolean.parseBoolean(norm(cell(row, idx, "Is Active", rdr)));

        PersonRow p = new PersonRow(
            0,
            code,
            norm(cell(row, idx, "Full Name", rdr)),
            emailKlx.toLowerCase(Locale.ROOT),
            nullIfBlank(cell(row, idx, "Email", rdr)),
            nullIfBlank(cell(row, idx, "Client Email", rdr)),
            norm(cell(row, idx, "Employee Type", rdr)),
            bu.isEmpty() ? null : bu,
            otherBu.isEmpty() ? null : otherBu,
            nullIfBlank(cell(row, idx, "Role", rdr)),
            nullIfBlank(cell(row, idx, "Job Title", rdr)),
            nullIfBlank(cell(row, idx, "Gender", rdr)),
            date(row, idx, "Date Of Birth", rdr),
            date(row, idx, "Entry Date", rdr),
            date(row, idx, "Internalization Date", rdr),
            date(row, idx, "Leave Date", rdr),
            nullIfBlank(cell(row, idx, "Manager Email", rdr)),
            isActive, r+1
        );
        persons.upsert(p);
        imported++;
      }
      return imported;
    }
  }

  private static Map<String,Integer> headerIndex(Sheet s) {
    Row r = s.getRow(0);
    Map<String,Integer> idx = new HashMap<>();
    for (int c = 0; c < r.getLastCellNum(); c++) {
      Cell cell = r.getCell(c);
      if (cell != null && cell.getCellType() != org.apache.poi.ss.usermodel.CellType.BLANK) {
        idx.put(cell.getStringCellValue().trim(), c);
      }
    }
    return idx;
  }

  private static String cell(Row r, Map<String,Integer> idx, String name, XlsxReader rdr) {
    Integer c = idx.get(name);
    if (c == null) return "";
    return rdr.str(r.getCell(c));
  }

  private static LocalDate date(Row r, Map<String,Integer> idx, String name, XlsxReader rdr) {
    Integer c = idx.get(name);
    if (c == null) return null;
    return rdr.date(r.getCell(c));
  }

  private static String norm(String s) { return s == null ? "" : s.trim(); }
  private static String nullIfBlank(String s) { String n = norm(s); return n.isEmpty() ? null : n; }
}
