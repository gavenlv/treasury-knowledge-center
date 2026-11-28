package com.treasury.knowledge.catalog;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.util.List;

public final class JsonConverters {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {
    };
    private static final TypeReference<List<AnswerOption>> OPTION_LIST = new TypeReference<>() {
    };
    private static final TypeReference<List<VideoLink>> VIDEO_LIST = new TypeReference<>() {
    };

    private JsonConverters() {
    }

    private static <T> T read(String json, TypeReference<T> type) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readValue(json, type);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to read stored JSON content", ex);
        }
    }

    private static String write(Object value, Object fallback) {
        try {
            return MAPPER.writeValueAsString(value == null ? fallback : value);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialise content", ex);
        }
    }

    @Converter
    public static class StringListConverter implements AttributeConverter<List<String>, String> {

        @Override
        public String convertToDatabaseColumn(List<String> attribute) {
            return write(attribute, List.of());
        }

        @Override
        public List<String> convertToEntityAttribute(String dbData) {
            List<String> value = read(dbData, STRING_LIST);
            return value == null ? List.of() : value;
        }
    }

    @Converter
    public static class OptionListConverter implements AttributeConverter<List<AnswerOption>, String> {

        @Override
        public String convertToDatabaseColumn(List<AnswerOption> attribute) {
            return write(attribute, List.of());
        }

        @Override
        public List<AnswerOption> convertToEntityAttribute(String dbData) {
            List<AnswerOption> value = read(dbData, OPTION_LIST);
            return value == null ? List.of() : value;
        }
    }

    @Converter
    public static class VideoListConverter implements AttributeConverter<List<VideoLink>, String> {

        @Override
        public String convertToDatabaseColumn(List<VideoLink> attribute) {
            return write(attribute, List.of());
        }

        @Override
        public List<VideoLink> convertToEntityAttribute(String dbData) {
            List<VideoLink> value = read(dbData, VIDEO_LIST);
            return value == null ? List.of() : value;
        }
    }
}
