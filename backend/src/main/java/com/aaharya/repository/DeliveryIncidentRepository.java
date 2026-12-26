package com.aaharya.repository;

import com.aaharya.entity.DeliveryIncident;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeliveryIncidentRepository extends JpaRepository<DeliveryIncident, Long> {
  List<DeliveryIncident> findAllByOrderByCreatedAtDesc();
}
