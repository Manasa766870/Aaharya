package com.aaharya.repository;

import com.aaharya.entity.Donation;
import com.aaharya.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface DonationRepository extends JpaRepository<Donation, Long> {
  @EntityGraph(attributePaths = "donor")
  Optional<Donation> findById(Long id);

  @EntityGraph(attributePaths = "donor")
  List<Donation> findByDonorOrderByCreatedAtDesc(User donor);
  List<Donation> findByStatusOrderByCreatedAtDesc(String status);
  List<Donation> findByStatusIn(List<String> statuses);

  @EntityGraph(attributePaths = "donor")
  List<Donation> findAllByOrderByCreatedAtDesc();
  long countByStatus(String status);
  long countByDonor(User donor);
  long countByDonorAndStatus(User donor, String status);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<Donation> findWithLockById(Long id);

  @Query("""
    SELECT d FROM Donation d
    WHERE (:status IS NULL OR d.status = :status)
      AND (:category IS NULL OR LOWER(d.category) = LOWER(:category))
      AND (:city IS NULL OR LOWER(d.city) LIKE LOWER(CONCAT('%', :city, '%')) OR LOWER(d.pickupAddress) LIKE LOWER(CONCAT('%', :city, '%')))
      AND (:query IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(d.description) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(d.dietaryInformation) LIKE LOWER(CONCAT('%', :query, '%')))
      AND (:minQty IS NULL OR d.availableQuantity >= :minQty)
      AND (:deadlineBefore IS NULL OR d.collectionDeadline <= :deadlineBefore)
    ORDER BY d.createdAt DESC
  """)
  @EntityGraph(attributePaths = "donor")
  List<Donation> search(
      @Param("status") String status,
      @Param("category") String category,
      @Param("city") String city,
      @Param("query") String query,
      @Param("minQty") BigDecimal minQty,
      @Param("deadlineBefore") Instant deadlineBefore
  );

  @Query("SELECT COALESCE(SUM(d.quantity - d.availableQuantity), 0) FROM Donation d WHERE d.status IN ('ACCEPTED','VOLUNTEER_ASSIGNED','PICKED_UP','DELIVERED','COMPLETED')")
  BigDecimal sumRescuedQuantity();

  @Query("SELECT COALESCE(SUM(d.quantity - d.availableQuantity), 0) FROM Donation d WHERE d.donor = :donor AND d.status IN ('ACCEPTED','VOLUNTEER_ASSIGNED','PICKED_UP','DELIVERED','COMPLETED')")
  BigDecimal sumRescuedQuantityByDonor(@Param("donor") User donor);
}
