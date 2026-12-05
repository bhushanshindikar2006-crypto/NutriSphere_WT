package com.nutrisphere.medical.laboratory.extraction;

public interface OcrTextExtractor {
    boolean isAvailable();
    String extractText(byte[] imageBytes, String filename) throws Exception;
}
