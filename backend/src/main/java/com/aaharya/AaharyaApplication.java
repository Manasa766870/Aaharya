package com.aaharya;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class AaharyaApplication {
  public static void main(String[] args) { SpringApplication.run(AaharyaApplication.class, args); }
}