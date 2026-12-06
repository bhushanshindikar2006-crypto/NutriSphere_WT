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
        if (tessPrefix == null) {
            return false;
        }
        return isTesseractBinaryPresent();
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
        } catch (LinkageError err) {
            throw new IllegalStateException("Native Tesseract library is not installed on host: " + err.getMessage(), err);
        }
    }

    private boolean isTesseractBinaryPresent() {
        String[] bins = {"/opt/homebrew/bin/tesseract", "/usr/local/bin/tesseract", "/usr/bin/tesseract"};
        for (String b : bins) {
            if (new File(b).canExecute()) return true;
        }
        String path = System.getenv("PATH");
        if (path != null) {
            for (String dir : path.split(File.pathSeparator)) {
                if (new File(dir, "tesseract").canExecute()) return true;
            }
        }
        return false;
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
