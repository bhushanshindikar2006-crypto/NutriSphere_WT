package com.nutrisphere.medical.laboratory.extraction;

import lombok.extern.slf4j.Slf4j;
import net.sourceforge.tess4j.Tesseract;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.File;

@Component
@Slf4j
public class Tess4jOcrTextExtractor implements OcrTextExtractor {

    @Override
    public boolean isAvailable() {
        String tessPrefix = resolveTessdataPath();
        return tessPrefix != null;
    }

    @Override
    public String extractText(byte[] imageBytes, String filename) throws Exception {
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(imageBytes));
        if (img == null) {
            throw new IllegalStateException("Could not decode image bytes for OCR: " + filename);
        }

        Tesseract tesseract = new Tesseract();
        String tessdataPath = resolveTessdataPath();
        if (tessdataPath != null) {
            tesseract.setDatapath(tessdataPath);
        }
        tesseract.setLanguage("eng");

        try {
            return tesseract.doOCR(img);
        } catch (UnsatisfiedLinkError | NoClassDefFoundError err) {
            throw new IllegalStateException("Native Tesseract library is not installed on host: " + err.getMessage(), err);
        }
    }

    private String resolveTessdataPath() {
        String envPath = System.getenv("TESSDATA_PREFIX");
        if (envPath != null && new File(envPath, "eng.traineddata").exists()) {
            return envPath;
        }
        String[] candidates = {
            "/opt/homebrew/share/tessdata",
            "/usr/local/share/tessdata",
            "/usr/share/tesseract-ocr/4.00/tessdata",
            "/usr/share/tesseract-ocr/5/tessdata",
            "/usr/share/tessdata"
        };
        for (String dir : candidates) {
            if (new File(dir, "eng.traineddata").exists()) {
                return dir;
            }
        }
        return null;
    }
}
