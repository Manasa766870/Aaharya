package com.aaharya.service;

import com.aaharya.entity.PlatformSetting;
import com.aaharya.repository.PlatformSettingRepository;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;

@Service
public class SettingsService {
  private final PlatformSettingRepository repo;

  public SettingsService(PlatformSettingRepository repo) {
    this.repo = repo;
  }

  public String getString(String key, String fallback) {
    return repo.findById(key).map(PlatformSetting::getValue).orElse(fallback);
  }

  public boolean getBoolean(String key, boolean fallback) {
    return Boolean.parseBoolean(getString(key, String.valueOf(fallback)));
  }

  public int getInt(String key, int fallback) {
    try {
      return Integer.parseInt(getString(key, String.valueOf(fallback)));
    } catch (NumberFormatException e) {
      return fallback;
    }
  }

  public BigDecimal getDecimal(String key, BigDecimal fallback) {
    try {
      return new BigDecimal(getString(key, fallback.toPlainString()));
    } catch (NumberFormatException e) {
      return fallback;
    }
  }
}
