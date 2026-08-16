# Codex CLI + 9Router troubleshooting

## Triệu chứng 1: 404 — không có credential OpenAI

```text
unexpected status 404 Not Found: No active credentials for provider: openai
url: http://127.0.0.1:20128/v1/responses
```

### Nguyên nhân

Codex CLI gửi model không có prefix, ví dụ `gpt-5.6-terra`. 9Router suy luận provider là `openai`, trong khi credential hiện có thuộc provider Codex OAuth.

### Cách sửa

Mở `%USERPROFILE%\.codex\config.toml`:

```toml
model = "cx/gpt-5.6-terra"
model_provider = "9router"

[model_providers.9router]
name = "9Router"
base_url = "http://127.0.0.1:20128/v1"
wire_api = "responses"
```

Prefix `cx/` buộc 9Router route model qua provider Codex OAuth.

## Triệu chứng 2: 400 — `input[0].content`

```text
[codex/gpt-5.6-terra] [400]: {
  "error": {
    "message": "Unknown parameter: 'input[0].content'.",
    "type": "invalid_request_error",
    "param": "input[0].content",
    "code": "unknown_parameter"
  }
}
```

### Nguyên nhân

Codex CLI gửi item đăng ký tool với `type: "additional_tools"`. 9Router chuyển tiếp item này cùng field `content`, nhưng OpenAI Responses API không chấp nhận `content` trên loại item đó.

Bug upstream liên quan:

- Issue: https://github.com/decolua/9router/issues/2497
- PR: https://github.com/decolua/9router/pull/2796

Nếu PR chưa được merge vào bản 9Router đang dùng, cần patch bundle local. Update hoặc reinstall 9Router sẽ ghi đè patch.

## Patch tái sử dụng

Chạy PowerShell sau khi update 9Router:

```powershell
$chunk = "$env:APPDATA\npm\node_modules\9router\app\.next-cli-build\server\chunks\318.js"
$text = [System.IO.File]::ReadAllText($chunk)
$old = 'Array.isArray(b.input)&&(b.input=b.input.filter(a=>{if("string"==typeof a&&s.test(a))return!1;'
$new = 'Array.isArray(b.input)&&(b.input=b.input.map(a=>{if(!a||"additional_tools"!==a.type)return a;let{content:b,...c}=a;return c})),Array.isArray(b.input)&&(b.input=b.input.filter(a=>{if("string"==typeof a&&s.test(a))return!1;'

$count = ([regex]::Matches($text, [regex]::Escape($old))).Count
if ($count -ne 1) {
  throw "Không tìm thấy đúng một patch target trong $chunk; bundle có thể đã đổi. Tìm transformRequest của provider codex trước khi sửa."
}

[System.IO.File]::WriteAllText($chunk, $text.Replace($old, $new), [System.Text.UTF8Encoding]::new($false))
```

Patch loại riêng field `content` khỏi `additional_tools`; các field `role`, `tools` và metadata khác được giữ nguyên.

### Nếu tên chunk hoặc biến minify thay đổi

Tìm chunk chứa Codex transformer:

```powershell
Get-ChildItem "$env:APPDATA\npm\node_modules\9router\app\.next-cli-build\server\chunks\*.js" |
  Select-String 'super\("codex"' |
  Select-Object -ExpandProperty Path -Unique
```

Trong file tìm được, xác định `transformRequest` của class Codex. Thêm bước map trước filter `input`:

```js
b.input = b.input.map((item) => {
  if (!item || item.type !== "additional_tools") return item;
  const { content, ...rest } = item;
  return rest;
});
```

Không thay mọi `additional_tools` trong bundle; nhiều occurrence chỉ là enum hoặc transformer của provider khác.

## Restart 9Router

```powershell
$processes = Get-CimInstance Win32_Process |
  Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -match '9router' }

foreach ($process in $processes) {
  Stop-Process -Id $process.ProcessId -Force -Confirm:$false
}

Start-Process -FilePath '9router' -ArgumentList '--tray', '--skip-update' -WindowStyle Hidden
```

## Verify

Health check:

```powershell
Invoke-WebRequest http://127.0.0.1:20128/api/health -UseBasicParsing
```

Test Codex có tool call, không chỉ chat text:

```powershell
node "$env:USERPROFILE\.claude\plugins\cache\openai-codex\codex\1.0.6\scripts\codex-companion.mjs" task "Run pwd once, then reply with exactly: patched Codex tools verified"
```

Kết quả đạt:

```text
Command completed: ... pwd (exit 0)
patched Codex tools verified
```

## Checklist sau mỗi lần update 9Router

1. Kiểm tra version: `9router --version` hoặc đọc package `version`.
2. Xác nhận `%USERPROFILE%\.codex\config.toml` vẫn dùng model prefix `cx/`.
3. Thử Codex với một tool call.
4. Nếu gặp lại `input[0].content`, kiểm tra upstream PR đã merge chưa.
5. Nếu chưa merge, áp patch bundle rồi restart 9Router.
6. Nếu patch target không còn khớp, tìm lại Codex `transformRequest`; không replace mù toàn bundle.
