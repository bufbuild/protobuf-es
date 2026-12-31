// Copyright 2021-2026 Buf Technologies, Inc.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { suite, test } from "node:test";
import * as assert from "node:assert";
import {
  create,
  equals,
  protoInt64,
  toBinary,
  toJson,
} from "@bufbuild/protobuf";
import { FieldMaskSchema, ValueSchema } from "@bufbuild/protobuf/wkt";
import * as proto3_ts from "./gen/ts/extra/proto3_pb.js";
import * as proto2_ts from "./gen/ts/extra/proto2_pb.js";
import * as scalar_ts from "./gen/ts/extra/msg-scalar_pb.js";

void suite("serialization errors", () => {
  void suite("google.protobuf.FieldMask ", () => {
    void suite("lowerCamelCase path name irreversible", () => {
      const fieldMask = create(FieldMaskSchema, {
        paths: ["user.displayName", "photo"],
      });
      void test("toJson", () => {
        assert.throws(
          () => {
            toJson(FieldMaskSchema, fieldMask);
          },
          {
            message:
              'cannot encode message google.protobuf.FieldMask to JSON: lowerCamelCase of path name "user.displayName" is irreversible',
          },
        );
      });
      void test("toBinary", () => {
        assert.doesNotThrow(() => {
          toBinary(FieldMaskSchema, fieldMask);
        });
      });
    });
  });
  void suite("google.protobuf.Value", () => {
    void suite("unset value", () => {
      // Absence of any variant indicates an error.
      // See struct.proto
      const value = create(ValueSchema);
      void test("toJson", () => {
        assert.throws(() => toJson(ValueSchema, value), {
          message: "google.protobuf.Value must have a value",
        });
      });
      void test("toBinary", () => {
        assert.doesNotThrow(() => toBinary(ValueSchema, value));
      });
    });
    void suite("numberValue NaN", () => {
      const value = create(ValueSchema, {
        kind: { case: "numberValue", value: NaN },
      });
      void test("toJson", () => {
        assert.throws(() => toJson(ValueSchema, value), {
          message: "google.protobuf.Value cannot be NaN or Infinity",
        });
      });
      void test("toBinary", () => {
        assert.doesNotThrow(() => toBinary(ValueSchema, value));
      });
    });
    void suite("numberValue Infinity", () => {
      const value = create(ValueSchema, {
        kind: { case: "numberValue", value: Infinity },
      });
      void test("toJson", () => {
        assert.throws(() => toJson(ValueSchema, value), {
          message: "google.protobuf.Value cannot be NaN or Infinity",
        });
      });
      void test("toBinary", () => {
        assert.doesNotThrow(() => toBinary(ValueSchema, value));
      });
    });
    void suite("numberValue -Infinity", () => {
      const value = create(ValueSchema, {
        kind: { case: "numberValue", value: -Infinity },
      });
      void test("toJson", () => {
        assert.throws(() => toJson(ValueSchema, value), {
          message: "google.protobuf.Value cannot be NaN or Infinity",
        });
      });
      void test("toBinary", () => {
        assert.doesNotThrow(() => toBinary(ValueSchema, value));
      });
    });
  });
  void suite("enum field", () => {
    const desc = proto3_ts.Proto3MessageSchema;
    const msg = create(desc);
    // @ts-expect-error TS2322
    msg.singularEnumField = "abc";
    void test("toJson", () => {
      assert.throws(() => toJson(desc, msg), {
        message:
          /^cannot encode enum spec.Proto3Enum to JSON: expected number, got "abc"$/,
      });
    });
    test("toBinary", () => {
      assert.throws(() => toBinary(desc, msg), {
        message:
          /^cannot encode field spec.Proto3Message.singular_enum_field to binary: invalid int32: NaN$/,
      });
    });
  });
  void suite("repeated enum field", () => {
    const desc = proto3_ts.Proto3MessageSchema;
    const msg = create(desc);
    // @ts-expect-error TS2322
    msg.repeatedEnumField = ["abc"];
    test("toJson", () => {
      assert.throws(() => toJson(desc, msg), {
        message:
          /^cannot encode enum spec.Proto3Enum to JSON: expected number, got "abc"$/,
      });
    });
    test("toBinary", () => {
      assert.throws(() => toBinary(desc, msg), {
        message:
          /^cannot encode field spec.Proto3Message.repeated_enum_field to binary: invalid int32: NaN$/,
      });
    });
  });
  void suite("required field", () => {
    const desc = proto2_ts.Proto2MessageSchema;
    const msg = create(desc);
    test("toJson", () => {
      assert.throws(() => toJson(desc, msg), {
        message:
          /^cannot encode field spec.Proto2Message.required_string_field to JSON: required field not set$/,
      });
    });
    test("toBinary", () => {
      assert.throws(() => toBinary(desc, msg), {
        message:
          /^cannot encode field spec.Proto2Message.required_string_field to binary: required field not set$/,
      });
    });
  });
  void test("implicit fields set to undefined", () => {
    const schema = proto3_ts.Proto3MessageSchema;
    const zeroMessage = create(schema);
    const message = Object.assign(create(schema), {
      singularStringField: undefined,
      singularBytesField: undefined,
      singularInt32Field: undefined,
      singularFloatField: undefined,
      singularBoolField: undefined,
      singularEnumField: undefined,
    });

    assert.ok(equals(schema, message, zeroMessage));
    assert.deepStrictEqual(
      toBinary(schema, message),
      toBinary(schema, zeroMessage),
    );
    assert.deepStrictEqual(
      toJson(schema, message, { alwaysEmitImplicit: false }),
      toJson(schema, zeroMessage, { alwaysEmitImplicit: false }),
    );
    assert.deepStrictEqual(
      toJson(schema, message, { alwaysEmitImplicit: true }),
      toJson(schema, zeroMessage, { alwaysEmitImplicit: true }),
    );
  });
  void test("oneof field set to undefined", () => {
    const schema = proto3_ts.Proto3MessageSchema;
    const zeroMessage = create(schema, {
      either: { case: "oneofStringField", value: "" },
    });
    const message = Object.assign(create(schema), {
      either: { case: "oneofStringField", value: undefined },
    });

    assert.deepStrictEqual(
      toBinary(schema, message),
      toBinary(schema, zeroMessage),
    );
    assert.deepStrictEqual(
      toJson(schema, message),
      toJson(schema, zeroMessage),
    );
  });
  type ScalarCase = {
    name: string;
    val(m: scalar_ts.ScalarValuesMessage): void;
    jsonErr: RegExp | null;
    binaryErr: RegExp | null;
  };
  for (const kase of [
    {
      name: "int32 field string",
      val(m) {
        // @ts-expect-error TS2322
        m.int32Field = "abc";
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.int32_field to JSON: expected number \(int32\), got "abc"$/,
      binaryErr:
        /^cannot encode field spec.ScalarValuesMessage.int32_field to binary: invalid int32: NaN$/,
    },
    {
      name: "uint32 field -1",
      val(m) {
        m.uint32Field = -1;
      },
      jsonErr: null,
      binaryErr:
        /^cannot encode field spec.ScalarValuesMessage.uint32_field to binary: invalid uint32: -1$/,
    },
    {
      name: "string field 123",
      val(m) {
        // @ts-expect-error TS2322
        m.stringField = 123;
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.string_field to JSON: expected string, got 123$/,
      binaryErr: null,
    },
    {
      name: `bool field "abc"`,
      val(m) {
        // @ts-expect-error TS2322
        m.boolField = "abc";
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.bool_field to JSON: expected boolean, got "abc"/,
      binaryErr: null,
    },
    {
      name: "int64 field true",
      val(m) {
        // @ts-expect-error TS2322
        m.int64Field = true;
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.int64_field to JSON: expected bigint \(int64\), got true/,
      // With bigint, BigInt(true) === 1n and the value silently encodes; the
      // string fallback rejects "true".
      binaryErr: protoInt64.supported
        ? null
        : /^cannot encode field spec.ScalarValuesMessage.int64_field to binary: invalid int64: true$/,
    },
    {
      name: "uint64 field -1",
      val(m) {
        m.uint64Field = BigInt(-1);
      },
      jsonErr: null,
      binaryErr:
        /^cannot encode field spec.ScalarValuesMessage.uint64_field to binary: invalid uint64: -1$/,
    },
    {
      name: "uint64 field Infinity",
      val(m) {
        // @ts-expect-error TS2322: Type number is not assignable to type bigint
        m.uint64Field = Number.POSITIVE_INFINITY;
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.uint64_field to JSON: expected bigint \(uint64\): Infinity out of range/,
      // bigint throws a native BigInt() error; the string fallback throws its
      // own uniform message.
      binaryErr: protoInt64.supported
        ? /^cannot encode field spec.ScalarValuesMessage.uint64_field to binary: The number Infinity cannot be converted to a BigInt because it is not an integer$/
        : /^cannot encode field spec.ScalarValuesMessage.uint64_field to binary: invalid uint64: Infinity$/,
    },
    {
      name: "bytes field true",
      val(m) {
        // @ts-expect-error TS2322
        m.bytesField = true;
      },
      jsonErr:
        /^cannot encode field spec.ScalarValuesMessage.bytes_field to JSON: expected Uint8Array, got true/,
      binaryErr:
        /^cannot encode field spec.ScalarValuesMessage.bytes_field to binary: invalid uint32: undefined$/,
    },
  ] satisfies ScalarCase[]) {
    void suite(`${kase.name}`, () => {
      const desc = scalar_ts.ScalarValuesMessageSchema;
      const msg = create(desc);
      kase.val(msg);
      void test("toJson", () => {
        if (kase.jsonErr === null) {
          assert.doesNotThrow(() => toJson(desc, msg));
        } else {
          assert.throws(() => toJson(desc, msg), { message: kase.jsonErr });
        }
      });
      void test("toBinary", () => {
        if (kase.binaryErr === null) {
          assert.doesNotThrow(() => toBinary(desc, msg));
        } else {
          assert.throws(() => toBinary(desc, msg), { message: kase.binaryErr });
        }
      });
    });
  }
  type RepeatedScalarCase = {
    name: string;
    val(m: scalar_ts.RepeatedScalarValuesMessage): void;
    jsonErr: RegExp | null;
    binaryErr: RegExp | null;
  };
  for (const kase of [
    {
      name: "repeated uint32 field [-1]",
      val(m) {
        m.uint32Field = [-1];
      },
      jsonErr: null,
      binaryErr:
        /^cannot encode field spec.RepeatedScalarValuesMessage.uint32_field to binary: invalid uint32: -1$/,
    },
    {
      name: `repeated int32 field ["abc"]`,
      val(m) {
        // @ts-expect-error TS2322
        m.int32Field = ["abc"];
      },
      jsonErr:
        /^cannot encode field spec.RepeatedScalarValuesMessage.int32_field to JSON: expected ReflectList \(INT32\), got "abc"$/,
      binaryErr:
        /^cannot encode field spec.RepeatedScalarValuesMessage.int32_field to binary: invalid int32: NaN$/,
    },
  ] satisfies RepeatedScalarCase[]) {
    void suite(`${kase.name}`, () => {
      const desc = scalar_ts.RepeatedScalarValuesMessageSchema;
      const msg = create(desc);
      kase.val(msg);
      void test("toJson", () => {
        if (kase.jsonErr === null) {
          assert.doesNotThrow(() => toJson(desc, msg));
        } else {
          assert.throws(() => toJson(desc, msg), { message: kase.jsonErr });
        }
      });
      void test("toBinary", () => {
        if (kase.binaryErr === null) {
          assert.doesNotThrow(() => toBinary(desc, msg));
        } else {
          assert.throws(() => toBinary(desc, msg), { message: kase.binaryErr });
        }
      });
    });
  }
});
