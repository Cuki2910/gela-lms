import assert from "node:assert/strict";

import { allowsFileType, MAX_MOCK_FILES } from "./file-validation";

assert.equal(MAX_MOCK_FILES, 5);
assert.equal(allowsFileType("*", { name: "essay.pdf", type: "application/pdf" }), true);
assert.equal(allowsFileType("pdf,docx", { name: "essay.pdf", type: "application/pdf" }), true);
assert.equal(allowsFileType("application/pdf", { name: "essay.bin", type: "application/pdf" }), true);
assert.equal(allowsFileType("png", { name: "essay.pdf", type: "application/pdf" }), false);
