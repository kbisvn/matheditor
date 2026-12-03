# KBIS Math Editor — plugin soạn công thức cho ONLYOFFICE

KBIS Math Editor là trình soạn công thức có giao diện kiểu MathType, chạy bên trong ONLYOFFICE Desktop Editors (Linux Mint Cinnamon và các bản Linux khác). Plugin được phát triển từ mã nguồn [Jack251970/Math-Editor](https://github.com/Jack251970/Math-Editor) (giấy phép MIT, nhánh `dev`). Bộ máy dựng công thức (Equation Engine) và thư viện mẫu công thức của bản gốc được chuyển sang JavaScript.

- Công thức được chèn **ngay tại vị trí con trỏ**, dưới dạng **đối tượng toán học gốc** của ONLYOFFICE, không phải ảnh. Khi lưu .docx, công thức được ghi thành **OMML**, mở và sửa được trong Microsoft Word.
- Có thể **sửa lại** công thức đã có trong tài liệu: đặt con trỏ vào công thức rồi mở plugin.
- Hỗ trợ **LaTeX** theo cả hai chiều: gõ LaTeX để tạo công thức, chép LaTeX hoặc MathML ra ngoài.
- **Đọc và sửa công thức MathType** (Equation.DSMT4/DSMT6, cùng Equation Editor 3.0 ở mức thử nghiệm) có trong tệp Word, rồi chuyển chúng thành công thức Word.
- Chạy **hoàn toàn offline**, không gọi dịch vụ nào bên ngoài và không cần trả phí.

## Yêu cầu

| ONLYOFFICE Desktop | Mức hỗ trợ |
|---|---|
| **10.0 (khuyến nghị)**, 9.5 trở lên | Đủ chức năng: chèn qua MathML, sửa công thức có sẵn, MathType |
| 9.1 – 9.4 | Chèn qua MathML, đọc MathType. Chưa sửa được công thức Word có sẵn (API `ApiMath` chỉ có từ 9.5) |
| 8.2 – 9.0 | Chèn qua LaTeX, đọc MathType |
| < 8.2 | Không hỗ trợ (chưa có `AddMathEquation`) |

## Cài đặt nhanh bằng một tệp (khuyến nghị)

Tệp `kbis-math-editor-<phiên bản>-setup.sh` chứa sẵn plugin. Nó tự tìm ONLYOFFICE đã cài trên máy (bản .deb, Flatpak hoặc Snap), kiểm tra phiên bản (cần 8.2 trở lên), đóng ONLYOFFICE nếu đang mở, rồi cài plugin.

```bash
bash kbis-math-editor-<phiên bản>-setup.sh                # cài cho tài khoản đang dùng
sudo bash kbis-math-editor-<phiên bản>-setup.sh --system  # cài cho mọi tài khoản (phòng máy)
bash kbis-math-editor-<phiên bản>-setup.sh --check        # kiểm tra trạng thái
bash kbis-math-editor-<phiên bản>-setup.sh --remove       # gỡ (thêm sudo và --system để gỡ bản toàn máy)
```

Với `--system`, plugin được cài vào thư mục chương trình ONLYOFFICE. Script cũng đặt một móc apt (`/etc/apt/apt.conf.d/99kbis-math-editor`) để plugin tự được cài lại sau mỗi lần cập nhật ONLYOFFICE. Tuỳ chọn `--yes` bỏ qua câu hỏi; `--no-restart` không đóng hay mở lại ONLYOFFICE.

## Cài đặt trên Linux Mint (thủ công)

1. Đóng ONLYOFFICE.
2. Giải nén gói `KBIS-Math-Editor-<phiên bản>-linux.tar.gz`, mở Terminal trong thư mục vừa giải nén, rồi chạy:
   ```bash
   ./install.sh
   ```
   Script chép plugin vào `~/.local/share/onlyoffice/desktopeditors/data/sdkjs-plugins/{83E69491-3D21-58BB-B632-FA11A47C83A2}`. Nếu thư mục này chưa có SDK plugin của ONLYOFFICE, script tạo liên kết tới SDK đó. Không cần quyền root.
3. Mở ONLYOFFICE. Mục **KBIS Math Editor** sẽ xuất hiện trong tab **Plugin**.

Để gỡ plugin, chạy `./install.sh --remove`.

**Cách khác:** nếu Trình quản lý plugin của phiên bản ONLYOFFICE đang dùng có mục cài plugin từ tệp, chọn tệp `kbis-math-editor-<phiên bản>.plugin`.

**Triển khai cho cả phòng máy:** chép thư mục `kbis-math-editor` vào `/opt/onlyoffice/desktopeditors/editors/sdkjs-plugins/{83E69491-3D21-58BB-B632-FA11A47C83A2}` (cần quyền root). Plugin sẽ có sẵn cho mọi tài khoản trên máy.

## Sử dụng

### Chèn công thức
Đặt con trỏ tại nơi cần chèn, rồi chọn **Plugin › KBIS Math Editor**. Soạn công thức, sau đó bấm **Chèn**.

- **Hàng ký hiệu (hàng 1):** quan hệ, khoảng trắng, toán tử, mũi tên, logic, tập hợp, chữ Hy Lạp…
- **Hàng mẫu (hàng 2):** ngoặc, phân số, căn, chỉ số, tổng và tích phân, gạch trên/dưới, mũi tên có chữ, ma trận, hộp…
- **Các tab mẫu:** Đại số, Đạo hàm – Tích phân, Thống kê – Xác suất, Ma trận, Tập hợp – Logic, Lượng giác, Hình học, Vật lý, Hoá học.
- **Ô LaTeX:** gõ LaTeX rồi bấm *Áp dụng*. Ô này cũng luôn hiển thị LaTeX của công thức đang soạn.
- **Mỗi dòng một công thức:** khi công thức có nhiều dòng (soạn bằng Enter), mỗi dòng được chèn thành một đoạn riêng.

Phím tắt giống MathType:

| Phím | Tác dụng | Phím | Tác dụng |
|---|---|---|---|
| Ctrl+F | Phân số | Ctrl+R | Căn bậc hai |
| Ctrl+H | Số mũ | Ctrl+L | Chỉ số dưới |
| Ctrl+J | Chỉ số trên và dưới | Ctrl+9 / Ctrl+[ | Ngoặc tròn / vuông |
| Tab, Shift+Tab | Sang ô kế tiếp / ô trước | Ctrl+Shift+E / Ctrl+Shift+= | Chế độ văn bản / toán |
| Ctrl+Z / Ctrl+Y | Hoàn tác / làm lại | Ctrl+B, Ctrl+I | Đậm, nghiêng |

### Sửa công thức có sẵn
Bấm vào công thức trong tài liệu (hoặc bôi đen đoạn văn chứa công thức), rồi mở plugin. Nếu đoạn văn chỉ có một công thức, plugin tự nạp công thức đó. Nếu có nhiều công thức, plugin hiện danh sách để chọn. Sửa xong, bấm **Chèn**: công thức cũ được thay đúng tại chỗ.

### Công thức MathType trong tệp Word
ONLYOFFICE chỉ hiển thị công thức MathType dưới dạng ảnh và không cho plugin đọc dữ liệu của chúng. Vì vậy KBIS Math Editor đọc dữ liệu MathType gốc (MTEF) trực tiếp từ tệp .docx:

1. Lưu tài liệu (**Ctrl+S**).
2. Mở plugin và bấm nút **MathType**. Chọn đúng tệp .docx đang mở, hoặc kéo thả tệp vào.
3. Danh sách công thức MathType hiện ra kèm hình xem trước. Sau đó có thể:
   - bấm **Sửa** để nạp một công thức vào trình soạn, chỉnh sửa, rồi bấm **Chèn**. Công thức MathType đó được thay bằng công thức Word tại đúng vị trí;
   - bấm **Chuyển tất cả** (hoặc **Chuyển các công thức đã chọn**) để đổi hàng loạt sang công thức Word (OMML).

Plugin so số công thức MathType trong tệp với số công thức trong tài liệu đang mở. Nếu hai số khác nhau, tức là tài liệu đã thay đổi mà chưa lưu, plugin **từ chối thay thế** để không thay nhầm chỗ.

Tệp `.doc` (Word 97-2003) cần được lưu lại dạng `.docx` trước.

## Cấu trúc mã nguồn

```
onlyoffice-plugin/kbis-math-editor/
  config.json             khai báo plugin (GUID, nút Chèn/Huỷ, cửa sổ modal, chỉ cho trình soạn văn bản)
  index.html              tải SDK ../v1/plugins.js do ONLYOFFICE cung cấp (offline)
  engine/                 Equation Engine chuyển từ C#: EquationRow, RowContainer, TextEquation,
                          các cấu trúc (phân số, căn, ngoặc, chỉ số, tổng/tích phân, ma trận…), con trỏ, undo, chọn vùng
  convert/latex-export.js   mô hình → LaTeX (chuyển 1:1 từ LatexConverter.cs, thêm dạng LaTeX chuẩn)
  convert/latex-import.js   LaTeX chuẩn, cùng LaTeX kiểu Office/ONLYOFFICE → mô hình
  convert/mathml-export.js  mô hình → MathML, đã điều chỉnh theo bộ nhập MathML của ONLYOFFICE để ra đúng OMML
  convert/cfb.js            đọc tệp OLE Compound File (oleObject*.bin)
  convert/mtef.js           đọc MathType MTEF v5 (và v3 ở mức thử nghiệm) → mô hình soạn được
  convert/docx-mathtype.js  đọc .docx (ZIP + giải nén DEFLATE), liệt kê công thức MathType theo thứ tự trong văn bản
  ui/                     giao diện kiểu MathType, hộp thoại MathType
  scripts/plugin.js       kết nối với ONLYOFFICE (callCommand, AddMathEquation, ApiMath, GetAllOleObjects)
  resources/              font STIX (OFL), biểu tượng nút lấy từ bản gốc, dữ liệu toolbar sinh tự động
```

Plugin chỉ dùng API đã được ONLYOFFICE công bố: `AddMathEquation`, `GetRangeBySelect`, `GetCurrentParagraph`, `ApiParagraph.GetElement/RemoveElement/AddElement`, `ApiMath.GetText`, `GetAllOleObjects`, `ApiOleObject.GetApplicationId`, `ApiDrawing.Select/Delete/GetParentParagraph`, và phương thức plugin `GetVersion`.

## Kiểm thử đã thực hiện

- Bộ máy dựng công thức được kiểm tra trong Chrome không giao diện (`tests/`), gồm 27 kịch bản soạn thảo, 37 biểu thức LaTeX và phép thử khứ hồi.
- Đã chạy thật trên ONLYOFFICE 9.4 và 10.0 (doctrenderer): cả 27 công thức mẫu và 32 công thức MathType mẫu đều thành đối tượng OMML (`m:f`, `m:rad`, `m:nary`, `m:d`, `m:m`, `m:acc`, `m:groupChr`…).
- Đã chạy thật plugin trong ONLYOFFICE Desktop Editors 10.0 trên Linux với các thao tác: chèn tại con trỏ, sửa công thức có sẵn (thay tại chỗ), sửa một công thức MathType, chuyển hàng loạt MathType, và từ chối thay khi tệp và tài liệu lệch nhau.

## Hạn chế đã biết

- Với tổng hoặc tích phân chỉ có **một cận**, ONLYOFFICE vẫn hiện ô cận trống. Bộ nhập MathML của ONLYOFFICE không cho ẩn ô này; trong Word, ô trống có thể bấm vào để xoá.
- Gạch chéo ngang qua biểu thức (strike-through, cancel) **chưa** chuyển được sang OMML. ONLYOFFICE biến mọi `menclose` thành khung, nên plugin bỏ gạch và giữ nội dung. Phép chia dài được thể hiện bằng `)` và gạch trên.
- Với cận trên/dưới của `lim`, ONLYOFFICE ghi các phần tử con của `<m:limUpp>` theo thứ tự `lim`, `e`, khác thứ tự mà lược đồ OMML quy định. Đây là cách ONLYOFFICE ghi tệp, nằm ngoài phạm vi plugin. Chưa kiểm tra được trên Microsoft Word, nên cần thử với công thức `lim` có cận trên.
- Một số ký tự riêng của font MathType (vùng Private Use) không có trong Unicode và sẽ bị bỏ qua; plugin hiện cảnh báo ⚠ cho các công thức có ký tự như vậy.
- Đọc MathType cần người dùng tự chọn tệp .docx, vì ONLYOFFICE không cho plugin đọc dữ liệu OLE. Công thức MathType nằm ở đầu trang (header) hoặc chân trang (footer) chưa được xử lý.

## Giấy phép

- Mã nguồn: MIT (kế thừa Math-Editor của Jack251970). Phần KBIS © 2026 Trường Tiểu học, THCS và THPT Kinh Bắc (KBIS).
- Font STIX: SIL Open Font License (xem `resources/fonts/STIX Font License 2010.pdf`).
- SDK plugin của ONLYOFFICE (`v1/plugins.js`) **không** được đóng gói kèm plugin; plugin dùng bản SDK có sẵn trong ONLYOFFICE.
