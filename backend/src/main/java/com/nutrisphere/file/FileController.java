package com.nutrisphere.file;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.file.dto.FileUploadResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
@RestController @RequestMapping("/api/files") @RequiredArgsConstructor
public class FileController {
    private final FileStorageService fileStorageService;
    private final SecurityUtils securityUtils;

    @PostMapping("/upload")
    public ApiResponse<FileUploadResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "general") String category,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId) {
        return ApiResponse.success(fileStorageService.store(file, securityUtils.getCurrentUserId(), category, entityType, entityId));
    }

    @PostMapping("/upload-license")
    public ApiResponse<FileUploadResponse> uploadLicense(
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.success(fileStorageService.storeLicense(file));
    }

    @GetMapping("/download/{id}")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id) {
        Long currentUserId = securityUtils.getCurrentUserId();
        Resource resource = fileStorageService.loadAsResource(id, currentUserId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @GetMapping("/public/{id}")
    public ResponseEntity<Resource> downloadPublicFile(@PathVariable Long id) {
        Resource resource = fileStorageService.loadPublicResource(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
