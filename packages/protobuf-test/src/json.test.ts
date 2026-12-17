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
  type MessageInitShape,
  type DescMessage,
  type JsonValue,
  createRegistry,
  create,
  fromBinary,
  toJson,
  enumToJson,
  fromJson,
  fromJsonString,
  toBinary,
  setExtension,
  getExtension,
  mergeFromJsonString,
  protoInt64,
} from "@bufbuild/protobuf";
import { FLOAT32_MAX, FLOAT32_MIN } from "@bufbuild/protobuf/wire";
import {
  RepeatedScalarValuesMessageSchema,
  ScalarValuesMessageSchema,
} from "./gen/ts/extra/msg-scalar_pb.js";
import { MapsMessageSchema } from "./gen/ts/extra/msg-maps_pb.js";
import { MessageFieldMessageSchema } from "./gen/ts/extra/msg-message_pb.js";
import { WrappersMessageSchema } from "./gen/ts/extra/wkt-wrappers_pb.js";
import {
  AnySchema,
  anyPack,
  anyUnpack,
  DurationSchema,
  EmptySchema,
  FieldMaskSchema,
  StructSchema,
  TimestampSchema,
  ValueSchema,
  FileOptionsSchema,
} from "@bufbuild/protobuf/wkt";
import * as ext_proto2 from "./gen/ts/extra/extensions-proto2_pb.js";
import * as ext_proto3 from "./gen/ts/extra/extensions-proto3_pb.js";
import * as proto3_ts from "./gen/ts/extra/proto3_pb.js";
import { OneofMessageSchema } from "./gen/ts/extra/msg-oneof_pb.js";
import { JsonNamesMessageSchema } from "./gen/ts/extra/msg-json-names_pb.js";
import { JSTypeProto2NormalMessageSchema } from "./gen/ts/extra/jstype-proto2_pb.js";
import {
  TestAllTypesProto3Schema,
  TestAllTypesProto3_AliasedEnumSchema,
} from "./gen/ts/google/protobuf/test_messages_proto3_pb.js";
import { compileMessage } from "./helpers.js";

void suite("JSON serialization", () => {
  test("emits the first name for aliased enum values", () => {
    const msg = create(TestAllTypesProto3Schema, { optionalAliasedEnum: 2 });
    assert.deepStrictEqual(toJson(TestAllTypesProto3Schema, msg), {
      optionalAliasedEnum: "ALIAS_BAZ",
    });
    assert.strictEqual(
      enumToJson(TestAllTypesProto3_AliasedEnumSchema, 2),
      "ALIAS_BAZ",
    );
    for (const name of ["ALIAS_BAZ", "MOO", "moo", "bAz"]) {
      assert.deepStrictEqual(
        fromJson(TestAllTypesProto3Schema, { optionalAliasedEnum: name }),
        msg,
      );
    }
  });
  testJson(
    ScalarValuesMessageSchema,
    {
      doubleField: 0.75,
      floatField: -0.75,
      int64Field: protoInt64.parse(-1),
      uint64Field: protoInt64.uParse(1),
      int32Field: -123,
      fixed64Field: protoInt64.uParse(1),
      fixed32Field: 123,
      boolField: true,
      stringField: "hello world",
      bytesField: new Uint8Array([
        104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100,
      ]),
      uint32Field: 123,
      sfixed32Field: -123,
      sfixed64Field: protoInt64.parse(-1),
      sint32Field: -1,
      sint64Field: protoInt64.parse(-1),
    },
    {
      doubleField: 0.75,
      floatField: -0.75,
      int64Field: "-1",
      uint64Field: "1",
      int32Field: -123,
      fixed64Field: "1",
      fixed32Field: 123,
      boolField: true,
      stringField: "hello world",
      bytesField: "aGVsbG8gd29ybGQ=",
      uint32Field: 123,
      sfixed32Field: -123,
      sfixed64Field: "-1",
      sint32Field: -1,
      sint64Field: "-1",
    },
  );
  testJson(
    RepeatedScalarValuesMessageSchema,
    {
      doubleField: [0.75, 0, 1],
      floatField: [0.75, -0.75],
      int64Field: [protoInt64.parse(-1), protoInt64.parse(-2)],
      uint64Field: [protoInt64.uParse(1), protoInt64.uParse(2)],
      int32Field: [-123, 500],
      fixed64Field: [protoInt64.uParse(1), protoInt64.uParse(99)],
      fixed32Field: [123, 999],
      boolField: [true, false, true],
      stringField: ["hello", "world"],
      bytesField: [
        new Uint8Array([104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100]),
      ],
      uint32Field: [123, 123],
      sfixed32Field: [-123, -123, -123],
      sfixed64Field: [
        protoInt64.parse(-1),
        protoInt64.parse(-2),
        protoInt64.parse(100),
      ],
      sint32Field: [-1, -2, 999],
      sint64Field: [
        protoInt64.parse(-1),
        protoInt64.parse(-99),
        protoInt64.parse(99),
      ],
    },
    {
      doubleField: [0.75, 0, 1],
      floatField: [0.75, -0.75],
      int64Field: ["-1", "-2"],
      uint64Field: ["1", "2"],
      int32Field: [-123, 500],
      fixed64Field: ["1", "99"],
      fixed32Field: [123, 999],
      boolField: [true, false, true],
      stringField: ["hello", "world"],
      bytesField: ["aGVsbG8gd29ybGQ="],
      uint32Field: [123, 123],
      sfixed32Field: [-123, -123, -123],
      sfixed64Field: ["-1", "-2", "100"],
      sint32Field: [-1, -2, 999],
      sint64Field: ["-1", "-99", "99"],
    },
  );
  testJson(
    MessageFieldMessageSchema,
    {
      messageField: { name: "test" },
      repeatedMessageField: [{ name: "a" }, { name: "b" }],
    },
    {
      messageField: { name: "test" },
      repeatedMessageField: [{ name: "a" }, { name: "b" }],
    },
  );
  testJson(
    MapsMessageSchema,
    {
      strStrField: { a: "str", b: "xx" },
      strInt32Field: { a: 123, b: 455 },
      strInt64Field: { a: protoInt64.parse(123) },
      strBoolField: { a: true, b: false },
      strBytesField: {
        a: new Uint8Array([
          104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100,
        ]),
      },
      int32StrField: { 123: "hello" },
      int64StrField: { "9223372036854775807": "hello" },
      boolStrField: { true: "yes", false: "no" },
      strMsgField: {
        a: {},
      },
      int32MsgField: {
        "32": {},
      },
      int64MsgField: {
        "64": {},
      },
      strEnuField: { a: 0, b: 1, c: 2 },
      int32EnuField: { 1: 0, 2: 1, 0: 2 },
      int64EnuField: { "-1": 0, "2": 1, "0": 2 },
    },
    {
      strStrField: { a: "str", b: "xx" },
      strInt32Field: { a: 123, b: 455 },
      strInt64Field: { a: "123" },
      strBoolField: { a: true, b: false },
      strBytesField: { a: "aGVsbG8gd29ybGQ=" },
      int32StrField: { "123": "hello" },
      int64StrField: { "9223372036854775807": "hello" },
      boolStrField: { true: "yes", false: "no" },
      strMsgField: { a: {} },
      int32MsgField: { "32": {} },
      int64MsgField: { "64": {} },
      strEnuField: {
        a: "MAPS_ENUM_ANY",
        b: "MAPS_ENUM_YES",
        c: "MAPS_ENUM_NO",
      },
      int32EnuField: {
        "0": "MAPS_ENUM_NO",
        "1": "MAPS_ENUM_ANY",
        "2": "MAPS_ENUM_YES",
      },
      int64EnuField: {
        "0": "MAPS_ENUM_NO",
        "2": "MAPS_ENUM_YES",
        "-1": "MAPS_ENUM_ANY",
      },
    },
  );
  testJson(
    OneofMessageSchema,
    {
      message: {
        case: "foo",
        value: {
          name: "max",
          toggle: false,
        },
      },
      scalar: { case: undefined },
      enum: { case: undefined },
    },
    {
      foo: { name: "max" },
    },
  );
  testJson(
    JsonNamesMessageSchema,
    {
      a: "a",
      b: "b",
      c: "c",
    },
    { "@type": "c", "": "b", a: "a" },
  );
  testJson(
    JSTypeProto2NormalMessageSchema,
    {
      fixed64Field: protoInt64.uParse(123),
      int64Field: protoInt64.parse(123),
      sfixed64Field: protoInt64.parse(123),
      sint64Field: protoInt64.parse(123),
      uint64Field: protoInt64.uParse(123),
      repeatedFixed64Field: [protoInt64.uParse(123)],
      repeatedInt64Field: [protoInt64.parse(123)],
      repeatedSfixed64Field: [protoInt64.parse(123)],
      repeatedSint64Field: [protoInt64.parse(123)],
      repeatedUint64Field: [protoInt64.uParse(123)],
    },
    {
      fixed64Field: "123",
      int64Field: "123",
      sfixed64Field: "123",
      sint64Field: "123",
      uint64Field: "123",
      repeatedFixed64Field: ["123"],
      repeatedInt64Field: ["123"],
      repeatedSfixed64Field: ["123"],
      repeatedSint64Field: ["123"],
      repeatedUint64Field: ["123"],
    },
  );
  void suite("wkt", () => {
    void suite("wrappers", () => {
      testJson(
        WrappersMessageSchema,
        {
          doubleValueField: 1.2,
          boolValueField: true,
          floatValueField: 1.3,
          int64ValueField: protoInt64.parse(4),
          uint64ValueField: protoInt64.parse(5),
          int32ValueField: 6,
          uint32ValueField: 7,
          stringValueField: "a",
          bytesValueField: new Uint8Array([
            104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100,
          ]),
        },
        {
          doubleValueField: 1.2,
          boolValueField: true,
          floatValueField: 1.3,
          int64ValueField: "4",
          uint64ValueField: "5",
          int32ValueField: 6,
          uint32ValueField: 7,
          stringValueField: "a",
          bytesValueField: "aGVsbG8gd29ybGQ=",
        },
      );
    });
    void suite("Any", () => {
      void test("without value encodes to JSON {}", () => {
        const any = create(AnySchema);
        assert.deepStrictEqual(toJson(AnySchema, any), {});
      });
      void test("decodes from JSON {}", () => {
        const jsonString = "{}";
        const a = fromJsonString(AnySchema, jsonString);
        assert.ok(a !== undefined);
        assert.strictEqual(a.typeUrl, "");
        assert.strictEqual(a.value.length, 0);
      });
      test(`encodes ${ValueSchema.typeName} with ${StructSchema.typeName} to JSON`, () => {
        const any = anyPack(
          ValueSchema,
          create(ValueSchema, {
            kind: {
              case: "structValue",
              value: {
                fields: {
                  foo: { kind: { case: "numberValue", value: 1 } },
                },
              },
            },
          }),
        );
        assert.deepStrictEqual(
          toJson(AnySchema, any, {
            registry: createRegistry(ValueSchema, StructSchema),
          }),
          {
            "@type": "type.googleapis.com/google.protobuf.Value",
            value: {
              foo: 1,
            },
          },
        );
      });
      test(`encodes ${StructSchema.typeName} to JSON`, () => {
        const str = anyPack(
          StructSchema,
          create(StructSchema, {
            fields: {
              foo: {
                kind: { case: "numberValue", value: 1 },
              },
            },
          }),
        );
        const got = toJson(AnySchema, str, {
          registry: createRegistry(StructSchema, ValueSchema),
        });
        assert.deepStrictEqual(got, {
          "@type": "type.googleapis.com/google.protobuf.Struct",
          value: { foo: 1 },
        });
      });
      test(`encodes ${ValueSchema.typeName} to JSON`, () => {
        const str = anyPack(
          ValueSchema,
          create(ValueSchema, {
            kind: { case: "numberValue", value: 1 },
          }),
        );
        const got = toJson(AnySchema, str, {
          registry: createRegistry(StructSchema, ValueSchema),
        });
        assert.deepStrictEqual(got, {
          "@type": "type.googleapis.com/google.protobuf.Value",
          value: 1,
        });
      });
      test(`decodes ${ValueSchema.typeName} from JSON`, () => {
        const want = create(ValueSchema, {
          kind: { case: "numberValue", value: 1 },
        });
        const any = fromJson(
          AnySchema,
          {
            "@type": "type.googleapis.com/google.protobuf.Value",
            value: 1,
          },
          { registry: createRegistry(StructSchema, ValueSchema) },
        );
        assert.deepStrictEqual(anyUnpack(any, ValueSchema), want);
      });
      test(`encodes ${EmptySchema.typeName} to JSON without value wrapper`, () => {
        const any = anyPack(EmptySchema, create(EmptySchema));
        assert.deepStrictEqual(
          toJson(AnySchema, any, { registry: createRegistry(EmptySchema) }),
          { "@type": "type.googleapis.com/google.protobuf.Empty" },
        );
      });
      test(`decodes ${EmptySchema.typeName} from JSON without value wrapper`, () => {
        const any = fromJson(
          AnySchema,
          { "@type": "type.googleapis.com/google.protobuf.Empty" },
          { registry: createRegistry(EmptySchema) },
        );
        assert.deepStrictEqual(
          anyUnpack(any, EmptySchema),
          create(EmptySchema),
        );
      });
      void test("json_name clash with Any.@type is not prevented", () => {
        const any = anyPack(
          JsonNamesMessageSchema,
          create(JsonNamesMessageSchema, { a: "a", b: "b", c: "c" }),
        );
        const got = toJson(AnySchema, any, {
          registry: createRegistry(JsonNamesMessageSchema),
        });
        assert.deepStrictEqual(got, {
          "@type": "type.googleapis.com/spec.JsonNamesMessage",
          "": "b",
          a: "a",
        });
      });
    });
    void suite("Duration", () => {
      const testDurationJson = (
        init: MessageInitShape<typeof DurationSchema>,
        json: string,
      ) => {
        testJson(DurationSchema, init, json);
      };
      void suite("3s", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(3),
            nanos: 0,
          },
          "3s",
        );
      });
      void suite("3s 1ms", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(3),
            nanos: 1000,
          },
          "3.000001s",
        );
      });
      void suite("3s 1ns", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(3),
            nanos: 1,
          },
          "3.000000001s",
        );
      });
      void suite("-3s 1ns", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(-3),
            nanos: -1,
          },
          "-3.000000001s",
        );
      });
      void suite("0s 5ns", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(0),
            nanos: 5,
          },
          "0.000000005s",
        );
      });
      void suite("0s -5ns", () => {
        testDurationJson(
          {
            seconds: protoInt64.parse(0),
            nanos: -5,
          },
          "-0.000000005s",
        );
      });
      void test("fromJson rejects malformed strings", () => {
        for (const json of ["1.0000000001s", "1sgarbage", "1.5s.7s"]) {
          assert.throws(() => fromJson(DurationSchema, json), {
            message: `cannot decode message google.protobuf.Duration from JSON: "${json}"`,
          });
        }
      });
      void suite("toJson errors", () => {
        void test("seconds too large", () => {
          const duration = create(DurationSchema, {
            seconds: protoInt64.parse(315576000000 + 1),
            nanos: 0,
          });
          assert.throws(() => toJson(DurationSchema, duration), {
            message:
              "cannot encode message google.protobuf.Duration to JSON: value out of range",
          });
        });
        void test("seconds too small", () => {
          const duration = create(DurationSchema, {
            seconds: protoInt64.parse(-315576000000 - 1),
            nanos: 0,
          });
          assert.throws(() => toJson(DurationSchema, duration), {
            message:
              "cannot encode message google.protobuf.Duration to JSON: value out of range",
          });
        });
        void test("nanos out of range", () => {
          for (const [seconds, nanos] of [
            [1, 1000000000],
            [-1, -1000000000],
          ]) {
            const duration = create(DurationSchema, {
              seconds: protoInt64.parse(seconds),
              nanos,
            });
            assert.throws(() => toJson(DurationSchema, duration), {
              message:
                "cannot encode message google.protobuf.Duration to JSON: value out of range",
            });
          }
        });
        void test("seconds wrong sign", () => {
          const duration = create(DurationSchema, {
            seconds: protoInt64.parse(-1),
            nanos: 1,
          });
          assert.throws(() => toJson(DurationSchema, duration), {
            message:
              "cannot encode message google.protobuf.Duration to JSON: nanos sign must match seconds sign",
          });
        });
        void test("nanos wrong sign", () => {
          const duration = create(DurationSchema, {
            seconds: protoInt64.parse(1),
            nanos: -1,
          });
          assert.throws(() => toJson(DurationSchema, duration), {
            message:
              "cannot encode message google.protobuf.Duration to JSON: nanos sign must match seconds sign",
          });
        });
        void test("signed zero is disregarded", () => {
          assert.doesNotThrow(() =>
            toJson(
              DurationSchema,
              create(DurationSchema, {
                seconds: protoInt64.parse(-1),
                nanos: 0,
              }),
            ),
          );
          assert.doesNotThrow(() =>
            toJson(
              DurationSchema,
              create(DurationSchema, {
                seconds: protoInt64.parse(-1),
                nanos: -0,
              }),
            ),
          );
        });
      });
    });
    testJson(TimestampSchema, {}, "1970-01-01T00:00:00Z");
    test(`fromJson decodes ${TimestampSchema.typeName}`, () => {
      const decode = (str: string, seconds: number, nanos: number) =>
        assert.deepStrictEqual(fromJson(TimestampSchema, str), {
          $typeName: "google.protobuf.Timestamp",
          seconds: protoInt64.parse(seconds),
          nanos,
        });

      decode("2025-01-27T11:42:15.689823456+01:00", 1737974535, 689823456);
      decode("2025-01-27T11:42:15.6898+01:00", 1737974535, 689800000);
      decode("2025-01-27T11:42:15.6+01:00", 1737974535, 600000000);
      decode("2025-01-27T11:42:15.0+01:00", 1737974535, 0);
      decode("2025-01-27T11:42:15+01:00", 1737974535, 0);
      decode("2025-01-27T11:42:15.689823456Z", 1737978135, 689823456);
      decode("2025-01-27T11:42:15.689800Z", 1737978135, 689800000);
      decode("2025-01-27T11:42:15.6898Z", 1737978135, 689800000);
      decode("2025-01-27T11:42:15.6Z", 1737978135, 600000000);
      decode("2025-01-27T11:42:15.0Z", 1737978135, 0);
      decode("2025-01-27T11:42:15Z", 1737978135, 0);
    });
    void suite("Timestamp", () => {
      void test("fromJson checks the last day of every month", () => {
        const lastDays = [
          ["2001-01-31", "2001-01-32"],
          ["2001-02-28", "2001-02-29"],
          ["2004-02-29", "2004-02-30"],
          ["1900-02-28", "1900-02-29"],
          ["2000-02-29", "2000-02-30"],
          ["2001-03-31", "2001-03-32"],
          ["2001-04-30", "2001-04-31"],
          ["2001-05-31", "2001-05-32"],
          ["2001-06-30", "2001-06-31"],
          ["2001-07-31", "2001-07-32"],
          ["2001-08-31", "2001-08-32"],
          ["2001-09-30", "2001-09-31"],
          ["2001-10-31", "2001-10-32"],
          ["2001-11-30", "2001-11-31"],
          ["2001-12-31", "2001-12-32"],
        ];
        for (const [lastDay, dayAfter] of lastDays) {
          assert.doesNotThrow(
            () => fromJson(TimestampSchema, `${lastDay}T00:00:00Z`),
            lastDay,
          );
          assert.throws(
            () => fromJson(TimestampSchema, `${dayAfter}T00:00:00Z`),
            {
              message:
                "cannot decode message google.protobuf.Timestamp from JSON: invalid RFC 3339 string",
            },
            dayAfter,
          );
        }
      });
      void test("fromJson checks the last value of the year and time fields", () => {
        const lastValues = [
          ["9999-12-31T23:59:59Z", "10000-01-01T00:00:00Z"],
          ["2001-01-01T23:00:00Z", "2001-01-01T24:00:00Z"],
          ["2001-01-01T00:59:00Z", "2001-01-01T00:60:00Z"],
          ["2001-01-01T00:00:59Z", "2001-01-01T00:00:60Z"],
          ["2001-01-01T00:00:00.999999999Z", "2001-01-01T00:00:00.9999999991Z"],
          ["2001-01-01T00:00:00+23:00", "2001-01-01T00:00:00+24:00"],
          ["2001-01-01T00:00:00-23:00", "2001-01-01T00:00:00-24:00"],
          ["2001-01-01T00:00:00+00:59", "2001-01-01T00:00:00+00:60"],
          ["2001-01-01T00:00:00-00:59", "2001-01-01T00:00:00-00:60"],
        ];
        for (const [lastValue, valueAfter] of lastValues) {
          assert.doesNotThrow(
            () => fromJson(TimestampSchema, lastValue),
            lastValue,
          );
          assert.throws(
            () => fromJson(TimestampSchema, valueAfter),
            {
              message:
                "cannot decode message google.protobuf.Timestamp from JSON: invalid RFC 3339 string",
            },
            valueAfter,
          );
        }
      });
      void test("fromJson rejects malformed strings", () => {
        const invalid = [
          "2001-00-01T00:00:00Z",
          "2001-13-01T00:00:00Z",
          "2001-01-00T00:00:00Z",
          "2001-01-01T00:00:00.Z",
          "2001-01-01T00:00:00",
          "2001-01-01t00:00:00Z",
          "2001-01-01T00:00:00z",
          "2001-01-01T00:00:00+0100",
          "2001-1-01T00:00:00Z",
          " 2001-01-01T00:00:00Z",
          "2001-01-01T00:00:00Z ",
        ];
        for (const json of invalid) {
          assert.throws(
            () => fromJson(TimestampSchema, json),
            {
              message:
                "cannot decode message google.protobuf.Timestamp from JSON: invalid RFC 3339 string",
            },
            json,
          );
        }
      });
      void test("toJson errors", () => {
        void test("nanos too large", () => {
          const timestamp = create(TimestampSchema, {
            seconds: protoInt64.parse(5000),
            nanos: 1000000000,
          });
          assert.throws(() => toJson(TimestampSchema, timestamp), {
            message:
              "cannot encode message google.protobuf.Timestamp to JSON: nanos must not be greater than 999999999",
          });
        });
      });
    });
    void suite("FieldMask", () => {
      testJson(
        FieldMaskSchema,
        {
          paths: ["user.display_name", "photo"],
        },
        "user.displayName,photo",
      );
      void test("toJson fails on invalid fieldmask paths", () => {
        const fieldMask = create(FieldMaskSchema, {
          paths: ["user.displayName", "photo"],
        });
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
      void test("fromJson fails on invalid json", () => {
        const json = "user.display_name,photo";
        assert.throws(
          () => {
            fromJson(FieldMaskSchema, json);
          },
          {
            message:
              "cannot decode message google.protobuf.FieldMask from JSON: path names must be lowerCamelCase",
          },
        );
      });
    });
    testJson(
      StructSchema,
      {
        fields: {
          a: { kind: { case: "numberValue", value: 123 } },
          b: { kind: { case: "stringValue", value: "abc" } },
        },
      },
      { a: 123, b: "abc" },
    );
    void suite("Value", () => {
      testJson(
        ValueSchema,
        {
          kind: { case: "boolValue", value: true },
        },
        true,
      );
      void test("encoding unset value to JSON raises error", () => {
        // Absence of any variant indicates an error.
        // See struct.proto
        const value = create(ValueSchema);
        assert.throws(() => toJson(ValueSchema, value), {
          message: "google.protobuf.Value must have a value",
        });
      });
      void test("numberValue must be finite", () => {
        assert.throws(
          () => {
            toJson(
              ValueSchema,
              create(ValueSchema, {
                kind: { case: "numberValue", value: NaN },
              }),
            );
          },
          { message: "google.protobuf.Value cannot be NaN or Infinity" },
        );

        assert.throws(
          () => {
            toJson(
              ValueSchema,
              create(ValueSchema, {
                kind: { case: "numberValue", value: Infinity },
              }),
            );
          },
          { message: "google.protobuf.Value cannot be NaN or Infinity" },
        );

        assert.throws(
          () => {
            toJson(
              ValueSchema,
              create(ValueSchema, {
                kind: { case: "numberValue", value: Number.POSITIVE_INFINITY },
              }),
            );
          },
          { message: "google.protobuf.Value cannot be NaN or Infinity" },
        );

        assert.throws(
          () => {
            toJson(
              ValueSchema,
              create(ValueSchema, {
                kind: { case: "numberValue", value: Number.NEGATIVE_INFINITY },
              }),
            );
          },
          { message: "google.protobuf.Value cannot be NaN or Infinity" },
        );
      });
      void suite("Value with Struct field", () => {
        testJson(
          ValueSchema,
          {
            kind: {
              case: "structValue",
              value: {
                fields: {
                  foo: { kind: { case: "numberValue", value: 1 } },
                },
              },
            },
          },
          { foo: 1 },
        );
      });
    });
  });
});

void suite("extensions in JSON", () => {
  void suite("proto2", () => {
    const extendeeDesc = ext_proto2.Proto2ExtendeeSchema;
    const jsonOpts = {
      registry: createRegistry(ext_proto2.file_extra_extensions_proto2),
    };
    void suite("string_ext", () => {
      const ext = ext_proto2.string_ext;
      const goldenJson = {
        "[proto2ext.string_ext]": "foo",
      };
      const goldenValue = "foo";
      void test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      void test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
    void suite("uint64_ext", () => {
      const ext = ext_proto2.uint64_ext;
      const goldenJson = {
        "[proto2ext.uint64_ext]": "123",
      };
      const goldenValue = protoInt64.parse(123);
      void test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      void test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
    void suite("uint64_ext_js_string", () => {
      const ext = ext_proto2.uint64_ext_js_string;
      const goldenJson = {
        "[proto2ext.uint64_ext_js_string]": "456",
      };
      const goldenValue = "456";
      test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
    void suite("wrapper_ext", () => {
      const ext = ext_proto2.wrapper_ext;
      const goldenJson = {
        "[proto2ext.wrapper_ext]": 789,
      };
      const goldenValue = 789;
      test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
    void suite("message_ext", () => {
      const ext = ext_proto2.message_ext;
      const goldenJson = {
        "[proto2ext.message_ext]": { stringField: "abc" },
      };
      const goldenValue = create(ext_proto2.Proto2ExtMessageSchema, {
        stringField: "abc",
      });
      test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
  });
  void suite("proto3", () => {
    const extendeeDesc = FileOptionsSchema;
    const jsonOpts = {
      registry: createRegistry(ext_proto3.file_extra_extensions_proto3),
    };
    void suite("uint32_ext", () => {
      const ext = ext_proto3.uint32_ext;
      const goldenJson = {
        "[proto3ext.uint32_ext]": 0,
      };
      const goldenValue = 0;
      test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
    void suite("message_ext", () => {
      const ext = ext_proto3.message_ext;
      const goldenJson = {
        "[proto3ext.message_ext]": { stringField: "abc" },
      };
      const goldenValue = create(ext_proto3.Proto3ExtMessageSchema, {
        stringField: "abc",
      });
      test("encode", () => {
        const extendee = create(extendeeDesc);
        setExtension(extendee, ext, goldenValue);
        const json = toJson(extendeeDesc, extendee, jsonOpts);
        assert.deepStrictEqual(json, goldenJson);
      });
      test("decode", () => {
        const extendee = fromJson(extendeeDesc, goldenJson, jsonOpts);
        assert.deepStrictEqual(getExtension(extendee, ext), goldenValue);
      });
    });
  });
});

void suite("JsonReadOptions", () => {
  void suite("ignoreUnknownFields", () => {
    test("throws error when false", () => {
      assert.throws(() =>
        fromJsonString(proto3_ts.Proto3MessageSchema, '{ "unknown": 1 }', {
          ignoreUnknownFields: false,
        }),
      );
    });
    test("does not throw error when true", () => {
      assert.doesNotThrow(() =>
        fromJsonString(proto3_ts.Proto3MessageSchema, '{ "unknown": 1 }', {
          ignoreUnknownFields: true,
        }),
      );
    });
    test("defaults to false", () => {
      assert.throws(() =>
        fromJsonString(proto3_ts.Proto3MessageSchema, '{ "unknown": 1 }'),
      );
    });
  });
});

void suite("JsonWriteOptions", () => {
  void suite("alwaysEmitImplicit", () => {
    test("emits proto3 implicit fields", async () => {
      const descMessage = await compileMessage(`
        syntax="proto3";
        message M {
          int32 int32_field = 1;
          bool bool_field = 2;
          repeated int32 list_field = 3;
          map<int32, int32> map_field = 4;
        }
      `);
      const json = toJson(descMessage, create(descMessage), {
        alwaysEmitImplicit: true,
      });
      assert.deepStrictEqual(json, {
        int32Field: 0,
        boolField: false,
        listField: [],
        mapField: {},
      });
    });
    test("does not emit proto3 explicit fields", async () => {
      const descMessage = await compileMessage(`
        syntax="proto3";
        message M {
          oneof kind {
            int32 int32_field = 1;
          }
          optional int32 optional_field = 2;
        }
      `);
      const json = toJson(descMessage, create(descMessage), {
        alwaysEmitImplicit: true,
      });
      assert.deepStrictEqual(json, {});
    });
    test("emits proto2 implicit fields", async () => {
      const descMessage = await compileMessage(`
        syntax="proto2";
        message M {
          optional int32 optional_field = 1;
          repeated int32 list_field = 2;
          map<int32, int32> map_field = 3;
        }
      `);
      const json = toJson(descMessage, create(descMessage), {
        alwaysEmitImplicit: true,
      });
      assert.deepStrictEqual(json, {
        listField: [],
        mapField: {},
      });
    });
  });
  test("enumAsInteger", () => {
    const msg = create(proto3_ts.Proto3MessageSchema, {
      singularEnumField: proto3_ts.Proto3Enum.YES,
      optionalEnumField: proto3_ts.Proto3Enum.UNSPECIFIED,
      repeatedEnumField: [proto3_ts.Proto3Enum.YES, proto3_ts.Proto3Enum.NO],
      mapInt32EnumField: {
        1: proto3_ts.Proto3Enum.YES,
        2: proto3_ts.Proto3Enum.NO,
      },
      singularMessageField: {
        singularEnumField: proto3_ts.Proto3Enum.YES,
      },
    });
    const json = toJson(proto3_ts.Proto3MessageSchema, msg, {
      enumAsInteger: true,
    });
    assert.deepStrictEqual(json, {
      singularEnumField: 1,
      optionalEnumField: 0,
      repeatedEnumField: [1, 2],
      mapInt32EnumField: {
        1: 1,
        2: 2,
      },
      singularMessageField: {
        singularEnumField: 1,
      },
    });
  });
  void suite("useProtoFieldName", () => {
    test("prefers proto field name", () => {
      const msg = create(proto3_ts.Proto3MessageSchema, {
        singularStringField: "a",
      });
      const json = toJson(proto3_ts.Proto3MessageSchema, msg, {
        useProtoFieldName: true,
      });
      assert.deepStrictEqual(json, {
        singular_string_field: "a",
      });
    });
    test("prefers proto field name over json_name", () => {
      const msg = create(JsonNamesMessageSchema, {
        scalarField: "a",
      });
      const json = toJson(JsonNamesMessageSchema, msg, {
        useProtoFieldName: true,
      });
      assert.deepStrictEqual(json, {
        scalar_field: "a",
      });
    });
  });
});

void suite("parsing duplicate keys", () => {
  // Literal and alternate-casing duplicate field names are covered by the
  // conformance suite (*.JsonInput.FieldNameDuplicate*), so they are not
  // repeated here. What conformance does not cover is here: duplicate map keys,
  // unicode-escaped keys, the fromJson() value entry point, and merging.
  void suite("rejects duplicate map keys", () => {
    const cases: { name: string; json: string }[] = [
      {
        name: "literal string keys",
        json: `{"strStrField":{"a":"1","a":"2"}}`,
      },
      {
        name: "int32 keys differing by a leading zero",
        json: `{"int32StrField":{"1":"a","01":"b"}}`,
      },
      {
        name: "int64 keys differing by a leading zero",
        json: `{"int64StrField":{"1":"a","01":"b"}}`,
      },
      {
        name: "int64 keys differing by a redundant sign on zero",
        json: `{"int64StrField":{"0":"a","-0":"b"}}`,
      },
      {
        name: "unicode-escaped string key",
        json: `{"strStrField":{"\\u0061":"1","a":"2"}}`,
      },
      {
        name: "message-valued map keys differing by a leading zero",
        json: `{"int32MsgField":{"1":{},"01":{}}}`,
      },
    ];
    for (const { name, json } of cases) {
      void test(name, () => {
        assert.throws(() => fromJsonString(MapsMessageSchema, json), {
          message: /from JSON: duplicate (map key|object key) ".*"/,
        });
      });
    }
  });
  void test("accepts distinct 64-bit map keys", () => {
    // Guards canonicalization from over-collapsing keys that share a prefix:
    // "1" and "10" are distinct.
    const m = fromJsonString(
      MapsMessageSchema,
      `{"int64StrField":{"1":"a","10":"b"}}`,
    );
    assert.deepEqual(m.int64StrField, { "1": "a", "10": "b" });
  });
  void test("stores 64-bit map keys in canonical form", () => {
    // The same normalization that detects duplicates also canonicalizes the
    // stored key, matching the 32-bit path: "01" is stored as "1".
    const m = fromJsonString(MapsMessageSchema, `{"int64StrField":{"01":"x"}}`);
    assert.deepEqual(m.int64StrField, { "1": "x" });
  });
  void test("rejects a unicode-escaped duplicate field name", () => {
    // JSON.parse collapses this to a single key, so only the raw-string scan
    // can detect it.
    assert.throws(
      () =>
        fromJsonString(
          proto3_ts.Proto3MessageSchema,
          `{"\\u0073ingularStringField":"a","singularStringField":"b"}`,
        ),
      { message: /from JSON: duplicate object key "singularStringField"/ },
    );
  });
  void test("rejects a duplicate field via the fromJson value entry point", () => {
    // fromJson() receives an already-parsed object, so it can only detect
    // distinct keys that resolve to the same field (proto name vs JSON name).
    assert.throws(
      () =>
        fromJson(proto3_ts.Proto3MessageSchema, {
          singular_string_field: "b",
          singularStringField: "a",
        }),
      { message: /singular_string_field from JSON: set multiple times/ },
    );
  });
  void test("rejects a duplicate oneof field when one occurrence is null", () => {
    // A null oneof scalar is skipped, but it still counts as the field being
    // present, so an alternate spelling of the same field is a duplicate.
    assert.throws(
      () =>
        fromJson(proto3_ts.Proto3MessageSchema, {
          oneof_int32_field: null,
          oneofInt32Field: 5,
        }),
      { message: /oneof_int32_field from JSON: set multiple times/ },
    );
  });
  void test("rejects a duplicate field when the JSON name comes first", () => {
    assert.throws(
      () =>
        fromJson(proto3_ts.Proto3MessageSchema, {
          singularStringField: "a",
          singular_string_field: "b",
        }),
      { message: /singular_string_field from JSON: set multiple times/ },
    );
  });
  void test("reports an invalid first occurrence before the duplicate", () => {
    // The first occurrence is decoded before the duplicate is rejected.
    assert.throws(
      () =>
        fromJson(proto3_ts.Proto3MessageSchema, {
          singularStringField: 123,
          singular_string_field: "b",
        }),
      (err: unknown) =>
        err instanceof Error &&
        /singular_string_field from JSON/.test(err.message) &&
        !/set multiple times/.test(err.message),
    );
  });
  void test("accepts one member in each of several oneofs", () => {
    const msg = fromJson(OneofMessageSchema, {
      e: "ONEOF_ENUM_A",
      value: 1,
      foo: { name: "a" },
    });
    assert.strictEqual(msg.enum.case, "e");
    assert.strictEqual(msg.scalar.case, "value");
    assert.strictEqual(msg.message.case, "foo");
  });
  void test("rejects two members of a oneof that is not the first one set", () => {
    // A conflict is detected in any oneof, not only in the first one set.
    assert.throws(
      () =>
        fromJson(OneofMessageSchema, {
          e: "ONEOF_ENUM_A",
          value: 1,
          error: "x",
        }),
      { message: /oneof set multiple times by value and error/ },
    );
    assert.throws(
      () =>
        fromJson(OneofMessageSchema, {
          value: 1,
          foo: { name: "a" },
          e: "ONEOF_ENUM_A",
          bar: { a: 1 },
        }),
      { message: /oneof set multiple times by foo and bar/ },
    );
  });
  void suite("merge", () => {
    void test("rejects duplicate keys within a single document", () => {
      const target = create(proto3_ts.Proto3MessageSchema);
      assert.throws(
        () =>
          mergeFromJsonString(
            proto3_ts.Proto3MessageSchema,
            target,
            `{"singularStringField":"a","singularStringField":"b"}`,
          ),
        { message: /from JSON: duplicate object key "singularStringField"/ },
      );
    });
    void test("merges the same key across separate documents", () => {
      const target = create(MapsMessageSchema);
      mergeFromJsonString(
        MapsMessageSchema,
        target,
        `{"strStrField":{"a":"1"}}`,
      );
      mergeFromJsonString(
        MapsMessageSchema,
        target,
        `{"strStrField":{"a":"2"}}`,
      );
      assert.deepEqual(target.strStrField, { a: "2" });
    });
  });
});

// Coverage for JSON parse errors to guard against regressions.
// We do not cover all cases here. Map fields and oneofs are incomplete,
// and bytes, string, and other scalar types are not tested.
// For serialization errors, see serialization-errors.test.ts
void suite("JSON parse errors", () => {
  test("fromJsonString() with invalid JSON", () => {
    assert.throws(() => fromJsonString(TestAllTypesProto3Schema, "}"), {
      message:
        /^cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: Unexpected token .*/,
    });
  });

  test("mergeFromJsonString() with invalid JSON", () => {
    const target = create(TestAllTypesProto3Schema);
    assert.throws(
      () => mergeFromJsonString(TestAllTypesProto3Schema, target, "}"),
      {
        message:
          /^cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: Unexpected token .*/,
      },
    );
  });

  test("unknown field", () => {
    expectJsonParseError(
      { notAKnownField: "abc" },
      `cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: key "notAKnownField" is unknown`,
    );
  });

  test("open enum value out of int32 range", () => {
    // Open enums accept unrecognized values, but enum values are always int32.
    expectJsonParseError(
      { optionalNestedEnum: 2147483648 },
      "cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_nested_enum from JSON: expected enum protobuf_test_messages.proto3.TestAllTypesProto3.NestedEnum: 2147483648 out of range",
    );
  });

  void suite("Any", () => {
    test("without @type", () => {
      assert.throws(
        () =>
          fromJson(AnySchema, {
            value: 123,
          }),
        {
          message:
            /^cannot decode message google.protobuf.Any from JSON: "@type" is empty/,
        },
      );
    });
    test("with blank @type", () => {
      assert.throws(
        () =>
          fromJson(AnySchema, {
            "@type": "",
          }),
        {
          message:
            /^cannot decode message google.protobuf.Any from JSON: "@type" is empty/,
        },
      );
    });
    test("with invalid type url in @type", () => {
      assert.throws(
        () =>
          fromJson(AnySchema, {
            "@type": "/",
          }),
        {
          message:
            /^cannot decode message google.protobuf.Any from JSON: "@type" is invalid/,
        },
      );
    });
  });

  test("singular scalar", () => {
    expectJsonParseError(
      { optionalDouble: "" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_double from JSON: expected number (float64), got ""`,
    );
    expectJsonParseError(
      { optionalDouble: "-1.89769e+308" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_double from JSON: expected number (float64), got "-1.89769e+308"`,
    );
    expectJsonParseError(
      { optionalDouble: Number.POSITIVE_INFINITY },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_double from JSON: unexpected infinite number`,
    );
    expectJsonParseError(
      { optionalDouble: Number.NaN },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_double from JSON: unexpected NaN number`,
    );
    expectJsonParseError(
      { optionalBytes: "not base 64" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_bytes from JSON: invalid base64 string`,
    );
    expectJsonParseError(
      { optionalInt32: "abc" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got "abc"`,
    );
    expectJsonParseError(
      { optionalInt32: true },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got true`,
    );
    expectJsonParseError(
      { optionalInt32: {} },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got object`,
    );
    expectJsonParseError(
      { optionalInt32: [] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got Array(0)`,
    );
  });

  test("repeated scalar", () => {
    expectJsonParseError(
      { repeatedInt32: "abc" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: expected Array, got "abc"`,
    );
    expectJsonParseError(
      { repeatedInt32: 123 },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: expected Array, got 123`,
    );
    expectJsonParseError(
      { repeatedInt32: true },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: expected Array, got true`,
    );
    expectJsonParseError(
      { repeatedInt32: { x: 1 } },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: expected Array, got object`,
    );
    expectJsonParseError(
      { repeatedInt32: [1, null] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: list item must not be null`,
    );
    expectJsonParseError(
      { repeatedInt32: ["abc"] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: list item #1: expected number (int32), got "abc"`,
    );
    expectJsonParseError(
      { repeatedInt32: [true] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: list item #1: expected number (int32), got true`,
    );
    expectJsonParseError(
      { repeatedInt32: [{}] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: list item #1: expected number (int32), got object`,
    );
    expectJsonParseError(
      { repeatedInt32: [[]] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_int32 from JSON: list item #1: expected number (int32), got Array(0)`,
    );
  });

  test("singular enum", () => {
    expectJsonParseError(
      { optionalForeignEnum: true },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: true`,
    );
    expectJsonParseError(
      { optionalForeignEnum: "abc" },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: "abc"`,
    );
    expectJsonParseError(
      { optionalForeignEnum: {} },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: object`,
    );
    expectJsonParseError(
      { optionalForeignEnum: [] },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: Array(0)`,
    );
  });

  test("repeated enum", () => {
    expectJsonParseError(
      { repeatedForeignEnum: "abc" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_foreign_enum from JSON: expected Array, got "abc"`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: 123 },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_foreign_enum from JSON: expected Array, got 123`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: true },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_foreign_enum from JSON: expected Array, got true`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: {} },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_foreign_enum from JSON: expected Array, got object`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: [1, null] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_foreign_enum from JSON: list item must not be null`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: [true] },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: true`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: ["abc"] },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: "abc"`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: [{}] },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: object`,
    );
    expectJsonParseError(
      { repeatedForeignEnum: [[]] },
      `cannot decode enum protobuf_test_messages.proto3.ForeignEnum from JSON: Array(0)`,
    );
  });

  test("singular message", () => {
    expectJsonParseError(
      { recursiveMessage: "abc" },
      `cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: "abc"`,
    );
    expectJsonParseError(
      { recursiveMessage: [] },
      `cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: Array(0)`,
    );
    expectJsonParseError(
      { recursiveMessage: true },
      `cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: true`,
    );
    expectJsonParseError(
      { recursiveMessage: 123 },
      `cannot decode message protobuf_test_messages.proto3.TestAllTypesProto3 from JSON: 123`,
    );
    expectJsonParseError(
      { recursiveMessage: { optionalInt32: "abc" } },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got "abc"`,
    );
  });

  test("repeated message", () => {
    expectJsonParseError(
      { repeatedNestedMessage: "abc" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_nested_message from JSON: expected Array, got "abc"`,
    );
    expectJsonParseError(
      { repeatedNestedMessage: 123 },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_nested_message from JSON: expected Array, got 123`,
    );
    expectJsonParseError(
      { repeatedNestedMessage: [null] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_nested_message from JSON: list item must not be null`,
    );
    expectJsonParseError(
      { repeatedNestedMessage: {} },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.repeated_nested_message from JSON: expected Array, got object`,
    );
    expectJsonParseError(
      { repeatedNestedMessage: [{ corecursive: { optionalInt32: "abc" } }] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.optional_int32 from JSON: expected number (int32), got "abc"`,
    );
  });

  test("map scalar", () => {
    expectJsonParseError(
      { mapInt32Int32: "abc" },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: expected object, got "abc"`,
    );
    expectJsonParseError(
      { mapInt32Int32: [] },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: expected object, got Array(0)`,
    );
    expectJsonParseError(
      { mapInt32Int32: 123 },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: expected object, got 123`,
    );
    expectJsonParseError(
      { mapInt32Int32: true },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: expected object, got true`,
    );
    expectJsonParseError(
      { mapInt32Int32: { 123: null } },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: map value must not be null`,
    );
    expectJsonParseError(
      { mapInt32Int32: { "not-an-int32": 123 } },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: invalid map key: expected number (int32), got "not-an-int32"`,
    );
    expectJsonParseError(
      { mapInt32Int32: { 123: "not-an-int32" } },
      `cannot decode field protobuf_test_messages.proto3.TestAllTypesProto3.map_int32_int32 from JSON: map entry 123: expected number (int32), got "not-an-int32"`,
    );
  });

  test("oneof", () => {
    expectJsonParseError(
      { oneofUint32: 1, oneofString: "a" },
      `cannot decode oneof protobuf_test_messages.proto3.TestAllTypesProto3.oneof_field from JSON: oneof set multiple times by oneof_uint32 and oneof_string`,
    );
  });

  function expectJsonParseError(input: JsonValue, errorMessage: string): void {
    let gotErrorMessage: unknown;
    try {
      fromJson(TestAllTypesProto3Schema, input);
    } catch (e) {
      gotErrorMessage = e instanceof Error ? e.message : e;
    }
    assert.strictEqual(gotErrorMessage, errorMessage);
  }
});

// Coverage for float values at the edge of the float32 range. Go and other
// implementations serialize the largest finite float32 in JSON as
// 3.4028235e+38, which is larger than the float64 representation of
// FLOAT32_MAX, but converts to FLOAT32_MAX when rounded to float32 precision.
// See https://github.com/connectrpc/connect-es/issues/1716
void suite("float32 range", () => {
  test("fromJson() accepts 3.4028235e+38", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: 3.4028235e38,
    });
    assert.strictEqual(msg.floatField, 3.4028235e38);
  });

  test("fromJson() accepts -3.4028235e+38", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: -3.4028235e38,
    });
    assert.strictEqual(msg.floatField, -3.4028235e38);
  });

  test("fromJson() accepts FLOAT32_MAX", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: FLOAT32_MAX,
    });
    assert.strictEqual(msg.floatField, FLOAT32_MAX);
  });

  test("fromJson() accepts FLOAT32_MIN", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: FLOAT32_MIN,
    });
    assert.strictEqual(msg.floatField, FLOAT32_MIN);
  });

  test("fromJson() accepts FLOAT32_MAX in a repeated field", () => {
    const msg = fromJson(RepeatedScalarValuesMessageSchema, {
      floatField: [3.4028235e38, -3.4028235e38],
    });
    assert.deepStrictEqual(msg.floatField, [3.4028235e38, -3.4028235e38]);
  });

  test("fromJson() rejects values that do not fit in a float32", () => {
    assert.throws(
      () => fromJson(ScalarValuesMessageSchema, { floatField: 3.5e38 }),
      (err: unknown) =>
        err instanceof Error &&
        err.message.startsWith(
          "cannot decode field spec.ScalarValuesMessage.float_field from JSON: expected number (float32)",
        ) &&
        err.message.endsWith("out of range"),
    );
  });

  test("JSON round-trip", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: 3.4028235e38,
    });
    assert.deepStrictEqual(toJson(ScalarValuesMessageSchema, msg), {
      floatField: 3.4028235e38,
    });
  });

  test("binary round-trip", () => {
    const msg = fromJson(ScalarValuesMessageSchema, {
      floatField: 3.4028235e38,
    });
    const msg2 = fromBinary(
      ScalarValuesMessageSchema,
      toBinary(ScalarValuesMessageSchema, msg),
    );
    // Encoding to binary rounds the value to float32 precision, which is
    // exactly FLOAT32_MAX.
    assert.strictEqual(msg2.floatField, FLOAT32_MAX);
  });
});

void suite("fromJson recursion limit", () => {
  // Nested google.protobuf.Any values.
  function makeNestedAny(depth: number): JsonValue {
    const root: Record<string, JsonValue> = {
      "@type": "type.googleapis.com/google.protobuf.Any",
    };
    let cursor = root;
    for (let i = 0; i < depth; i++) {
      const next: Record<string, JsonValue> = {
        "@type": "type.googleapis.com/google.protobuf.Any",
      };
      cursor.value = next;
      cursor = next;
    }
    return root;
  }
  // Nested TestAllTypesProto3 via its recursive_message field, as JSON.
  function makeNestedRecursiveMessage(depth: number): JsonValue {
    let message: JsonValue = {};
    for (let i = 0; i < depth; i++) {
      message = { recursiveMessage: message };
    }
    return message;
  }

  test("rejects deeply nested Any instead of overflowing the stack", () => {
    const registry = createRegistry(AnySchema);
    assert.throws(
      () => fromJson(AnySchema, makeNestedAny(1000), { registry }),
      /cannot decode message google.protobuf.Any from JSON: maximum recursion depth of 100 reached/,
    );
  });
  test("rejects deeply nested messages", () => {
    assert.throws(
      () =>
        fromJson(TestAllTypesProto3Schema, makeNestedRecursiveMessage(1000)),
      /maximum recursion depth of 100 reached/,
    );
  });
  test("rejects deeply nested Struct", () => {
    let struct: JsonValue = {};
    for (let i = 0; i < 1000; i++) {
      struct = { nested: struct };
    }
    assert.throws(
      () => fromJson(StructSchema, struct),
      /maximum recursion depth of 100 reached/,
    );
  });
  test("accepts nesting within the default limit", () => {
    assert.doesNotThrow(() =>
      fromJson(TestAllTypesProto3Schema, makeNestedRecursiveMessage(50)),
    );
  });
  test("honors a custom recursionLimit", () => {
    assert.throws(
      () =>
        fromJson(TestAllTypesProto3Schema, makeNestedRecursiveMessage(5), {
          recursionLimit: 3,
        }),
      /maximum recursion depth of 3 reached/,
    );
    assert.doesNotThrow(() =>
      fromJson(TestAllTypesProto3Schema, makeNestedRecursiveMessage(5), {
        recursionLimit: 10,
      }),
    );
  });
});

function testJson<Desc extends DescMessage>(
  desc: Desc,
  init: MessageInitShape<Desc>,
  json: JsonValue,
) {
  test(desc.typeName, () => {
    const msg = create(desc, init);
    assert.deepStrictEqual(toJson(desc, msg), json);
    assert.deepStrictEqual(fromJson(desc, json), msg);
  });
}
